package it.varco.browser

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/**
 * Beta 0.30: salva schede, workspace e impostazioni in state.json (cartella privata dell'app).
 * Scrive prima su un file temporaneo e poi lo rinomina: se il telefono si spegne a metà, il vecchio resta buono.
 */
class Store(ctx: Context) {
    private val file = File(ctx.filesDir, "state.json")
    /** Beta 0.51: l'abbinamento col PC sta da solo, fuori dal backup di Google (contiene il segreto del QR). */
    private val linkFile = File(ctx.filesDir, "link.json")
    /** Beta 0.52: la cronologia sta da sola: è lunga e cambia spesso, si riscrive solo quando cambia. */
    private val historyFile = File(ctx.filesDir, "history.json")
    private var historySign = ""

    fun load(): BrowserState {
        val s = BrowserState()
        try {
            if (file.exists()) read(JSONObject(file.readText()), s)
        } catch (_: Exception) {
            // File rovinato: si riparte puliti, ensureValid crea il workspace di base.
        }
        // Fino alla 0.50 l'abbinamento stava in state.json: se link.json non c'è ancora si legge da lì (in read).
        try {
            if (linkFile.exists()) s.link = readLink(JSONObject(linkFile.readText()).optJSONObject("link"))
        } catch (_: Exception) { }
        try {
            if (historyFile.exists()) JSONArray(historyFile.readText()).let { a ->
                for (i in 0 until a.length()) {
                    val v = a.optJSONArray(i) ?: continue
                    val url = v.optString(0)
                    if (UrlRules.isWebUrl(url)) s.history += Visit(url, v.optString(1), v.optLong(2))
                }
            }
        } catch (_: Exception) { }
        historySign = sign(s)
        s.ensureValid()
        return s
    }

    private fun sign(s: BrowserState) = "${s.history.size}|${s.history.firstOrNull()}|${s.history.lastOrNull()}"

    private fun readLink(l: JSONObject?): LinkConfig? {
        val secret = l?.optString("secret").orEmpty()
        if (l == null || secret.isEmpty() || l.optString("pcId").isEmpty()) return null
        return LinkConfig(
            l.getString("pcId"), l.optString("pcName", "PC"),
            l.optJSONArray("hosts")?.let { a -> (0 until a.length()).map { a.optString(it) } } ?: emptyList(),
            l.optInt("port", LinkRules.HTTP_PORT), secret, l.optString("deviceId").ifEmpty { LinkRules.newId(16) },
            l.optString("lastHost"),
            l.optJSONArray("workspaces")?.let { a -> (0 until a.length()).mapNotNull { a.optJSONObject(it) }.map { w ->
                w.optString("name") to (if (w.has("color")) w.optInt("color") else null) } } ?: emptyList(),
            l.optString("lastTarget", "tab"), l.optLong("lastContact"), l.optString("relay"), l.optString("relaySince"),
            l.optString("syncBm"), l.optString("syncPw"), l.optInt("sentBmRev", -1), l.optInt("sentPwRev", -1),
            l.optString("pcTheme"), l.optString("pcMode"))
    }

    private fun read(o: JSONObject, s: BrowserState) {
        o.optJSONObject("settings")?.let {
            s.settings.theme = it.optString("theme", "varco")
            s.settings.searchEngine = it.optString("searchEngine", "google").takeIf { e -> e in UrlRules.SEARCH_ENGINES } ?: "google"
            s.settings.desktopSite = it.optBoolean("desktopSite", false)
            s.settings.mode = it.optString("mode").takeIf { m -> m in Themes.MODES } ?: "scuro"
            s.settings.bar = if (it.optString("bar") == "pannello") "pannello" else "una"
            s.settings.shrinkBar = it.optBoolean("shrinkBar", true)
            s.settings.updateChecked = it.optLong("updateChecked")
            s.settings.updateVersion = it.optString("updateVersion")
            s.settings.updateUrl = it.optString("updateUrl")
            s.settings.updateTold = it.optString("updateTold")
            s.settings.adblock = it.optBoolean("adblock", true)
            s.settings.followPc = it.optBoolean("followPc", false)
            s.settings.pwExportedAt = it.optLong("pwExportedAt", 0)
        }
        o.optJSONArray("workspaces")?.let { a ->
            for (i in 0 until a.length()) {
                val w = a.optJSONObject(i) ?: continue
                val id = w.optString("id").ifEmpty { continue }
                if (id == BrowserState.INCOGNITO) continue
                s.workspaces += Workspace(id, w.optString("name", "Workspace").take(30), w.optInt("color", Themes.WORKSPACE_COLORS[0]),
                    w.optString("lock").takeIf(LockRules::valid) ?: "", w.optBoolean("bio", false))
            }
        }
        o.optJSONArray("tabs")?.let { a ->
            for (i in 0 until a.length()) {
                val t = a.optJSONObject(i) ?: continue
                val url = t.optString("url", UrlRules.HOME)
                s.tabs += Tab(
                    t.optString("id").ifEmpty { continue },
                    t.optString("workspace"),
                    if (url == UrlRules.HOME || UrlRules.isWebUrl(url)) url else UrlRules.HOME,
                    t.optString("title"),
                    t.optLong("lastUsed"),
                )
            }
        }
        s.link = readLink(o.optJSONObject("link"))
        o.optJSONArray("outbox")?.let { a ->
            for (i in 0 until a.length()) {
                val t = a.optJSONObject(i) ?: continue
                val url = t.optString("url")
                if (UrlRules.isWebUrl(url)) s.outbox += OutTab(t.optString("id").ifEmpty { LinkRules.newId() }, url, t.optString("title"),
                    t.optDouble("scroll", 0.0), t.optDouble("time", 0.0), t.optString("target", "tab"))
            }
        }
        s.bookmarks += SyncRules.bookmarksFromJson(o.optJSONArray("bookmarks"))
        s.bmRev = o.optInt("bmRev")
        s.pwRev = o.optInt("pwRev")
        o.optJSONArray("seenIncoming")?.let { a -> for (i in 0 until a.length()) s.seenIncoming += a.optString(i) }
        o.optJSONArray("closed")?.let { a ->
            for (i in 0 until a.length()) {
                val c = a.optJSONObject(i) ?: continue
                val url = c.optString("url")
                if (UrlRules.isWebUrl(url) && c.optString("id").isNotEmpty())
                    s.closed += ClosedTab(c.optString("id"), url, c.optString("title"), c.optString("workspace"), c.optLong("time"))
            }
        }
        o.optJSONObject("sitePerms")?.let { m ->
            m.keys().forEach { origin ->
                val kinds = m.optJSONObject(origin) ?: return@forEach
                val site = mutableMapOf<String, Boolean>()
                kinds.keys().forEach { k -> if (k in PermRules.KINDS) site[k] = kinds.optBoolean(k) }
                if (site.isNotEmpty()) s.sitePerms[origin] = site
            }
        }
        o.optJSONArray("adOff")?.let { a -> for (i in 0 until a.length()) a.optString(i).takeIf { it.isNotEmpty() }?.let { s.adOff += it } }
        o.optJSONArray("downloads")?.let { a -> for (i in 0 until a.length()) a.optLong(i, -1).takeIf { it >= 0 }?.let { s.downloads += it } }
        s.activeWorkspace = o.optString("activeWorkspace")
        o.optJSONObject("activeTab")?.let { m -> m.keys().forEach { k -> s.activeTab[k] = m.optString(k) } }
    }

    fun save(s: BrowserState) {
        val o = JSONObject()
            .put("version", 1)
            .put("settings", JSONObject().put("theme", s.settings.theme).put("searchEngine", s.settings.searchEngine).put("desktopSite", s.settings.desktopSite)
                .put("mode", s.settings.mode).put("bar", s.settings.bar).put("shrinkBar", s.settings.shrinkBar)
                .put("updateChecked", s.settings.updateChecked).put("updateVersion", s.settings.updateVersion)
                .put("updateUrl", s.settings.updateUrl).put("updateTold", s.settings.updateTold).put("adblock", s.settings.adblock).put("followPc", s.settings.followPc).put("pwExportedAt", s.settings.pwExportedAt))
            // Beta 0.55: l'incognito non si scrive mai (né il workspace, né le schede, né dov'eri).
            .put("workspaces", JSONArray().apply { s.workspaces.filter { !it.incognito }.forEach { put(JSONObject().put("id", it.id).put("name", it.name).put("color", it.color)
                .apply { if (it.locked) put("lock", it.lock).put("bio", it.bio) }) } })
            .put("tabs", JSONArray().apply {
                s.tabs.filter { !s.isIncognito(it.workspace) }.forEach { put(JSONObject().put("id", it.id).put("workspace", it.workspace).put("url", it.url).put("title", it.title).put("lastUsed", it.lastUsed)) }
            })
            .put("activeWorkspace", s.normalWorkspace())
            .put("activeTab", JSONObject(s.activeTab.filterKeys { it != BrowserState.INCOGNITO } as Map<*, *>))
        val link = JSONObject()
            .put("link", s.link?.let { l ->
                JSONObject().put("pcId", l.pcId).put("pcName", l.pcName).put("hosts", JSONArray(l.hosts)).put("port", l.port)
                    .put("secret", l.secret).put("deviceId", l.deviceId).put("lastHost", l.lastHost).put("lastTarget", l.lastTarget)
                    .put("lastContact", l.lastContact).put("relay", l.relay).put("relaySince", l.relaySince)
                    .put("syncBm", l.syncBm).put("syncPw", l.syncPw).put("sentBmRev", l.sentBmRev).put("sentPwRev", l.sentPwRev)
                    .put("pcTheme", l.pcTheme).put("pcMode", l.pcMode)
                    .put("workspaces", JSONArray().apply { l.workspaces.forEach { (n, c) -> put(JSONObject().put("name", n).apply { if (c != null) put("color", c) }) } })
            } ?: JSONObject.NULL)
        o.put("outbox", JSONArray().apply { s.outbox.forEach { put(JSONObject().put("id", it.id).put("url", it.url).put("title", it.title)
                .put("scroll", it.scroll).put("time", it.time).put("target", it.target)) } })
            .put("seenIncoming", JSONArray(s.seenIncoming))
            .put("bookmarks", SyncRules.bookmarksToJson(s.bookmarks)).put("bmRev", s.bmRev).put("pwRev", s.pwRev)
            .put("closed", JSONArray().apply { s.closed.filter { !s.isIncognito(it.workspace) }.forEach { put(JSONObject().put("id", it.id).put("url", it.url).put("title", it.title).put("workspace", it.workspace).put("time", it.time)) } })
            .put("sitePerms", JSONObject().apply { s.sitePerms.forEach { (origin, kinds) -> put(origin, JSONObject(kinds as Map<*, *>)) } })
            .put("adOff", JSONArray(s.adOff.toList()))
            .put("downloads", JSONArray(s.downloads))
        val sign = sign(s)
        if (sign != historySign) {
            write(historyFile, JSONArray().apply { s.history.forEach { put(JSONArray().put(it.url).put(it.title).put(it.time)) } })
            historySign = sign
        }
        // Prima l'abbinamento: se il telefono si spegne a metà, quello di state.json vecchio è ancora al suo posto.
        write(linkFile, link)
        write(file, o)
    }

    private fun write(target: File, o: Any) {
        val tmp = File(target.parentFile, target.name + ".tmp")
        tmp.writeText(o.toString())
        if (!tmp.renameTo(target)) { target.delete(); tmp.renameTo(target) }
    }
}
