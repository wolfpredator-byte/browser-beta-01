package it.varco.browser

import android.os.Build
import android.os.Handler
import android.os.Looper
import org.json.JSONArray
import org.json.JSONObject
import java.net.SocketTimeoutException
import java.util.concurrent.Executors

/**
 * Beta 0.31: il collegamento col PC sulla rete di casa (protocollo in LinkRules.kt e lib/link-rules.cjs del PC).
 *
 * - Mentre VARCO è aperto chiede le novità al PC ogni pochi secondi (hello): così arrivano le schede mandate dal PC.
 * - Le schede da mandare stanno in state.outbox finché il PC non risponde: se sei fuori casa partono quando torni.
 * - Il PC si cerca prima all'ultimo indirizzo buono, poi a quelli del QR, poi con un broadcast UDP (se il router gli ha dato un altro IP).
 * - Beta 0.32: se il PC non si trova (sei fuori casa) e il PC ha acceso "Anche fuori casa", le schede passano da ntfy.sh,
 *   cifrate come in casa, e si leggono lì quelle che il PC ti ha mandato.
 * - Beta 0.33: in casa sincronizza anche preferiti e password (mai dal relay). L'hello porta le impronte degli
 *   elenchi del PC: se sono cambiate, o qui c'è qualcosa di nuovo, si mandano gli elenchi e si ricevono quelli fusi.
 *
 * - Beta 0.53, solo in casa: testo e file nei due sensi (file a pezzi da 1 MB, su un thread loro), le schede aperte sul PC
 *   («Sul PC adesso», chieste solo quando l'impronta nell'hello cambia) e il tema del PC per «Uguale al PC».
 *
 * La rete gira su un thread a parte; lo stato (state.link, state.outbox) si tocca solo sul thread principale.
 */
class Link(private val state: BrowserState, private val vault: Vault, var listener: Listener) {
    interface Listener {
        /** Beta 0.53: testi mandati dal PC. */
        fun onIncomingText(texts: List<String>) {}
        /** Beta 0.53: file che il PC offre: si scaricano con fetchFile. */
        fun onFileOffers(offers: List<FileOffer>) {}
        /** Beta 0.53: è cambiato l'elenco delle schede aperte sul PC (pcTabs) o il suo tema (link.pcTheme). */
        fun onPcTabs() {}
        fun onPcLook() {}
        fun onLinkChanged()
        fun onIncoming(tabs: List<Incoming>)
        /** Beta 0.51: com'è finito l'invio di una scheda appena mandata, oppure rimasta in coda. Arriva sempre. */
        fun onSendResult(tab: OutTab, result: SendResult)
        fun onUnpaired(reason: String)
        fun onSynced(bookmarks: Boolean, passwords: Boolean)
    }

    /** PC = aperta sul PC, RELAY = partita via internet, QUEUED = il PC non risponde, LATER = troppo lunga per internet, REFUSED = il PC non la vuole. */
    enum class SendResult { PC, RELAY, QUEUED, LATER, REFUSED }

    private class SyncResult(val bookmarks: List<Bookmark>?, val passwords: List<PwEntry>?, val bm: String, val pw: String?, val bmRev: Int, val pwRev: Int)

    data class Incoming(val id: String, val url: String, val title: String, val scroll: Double, val time: Double)
    data class FileOffer(val id: String, val name: String, val size: Long)
    data class PcTab(val url: String, val title: String, val workspace: String)

    /** Beta 0.53: le schede aperte sul PC all'ultimo contatto in casa. */
    var pcTabs: List<PcTab> = emptyList()
        private set
    private var tabsSign = ""
    /** Beta 0.53: i file viaggiano su un thread loro, così non fermano schede e sincronizzazione. */
    private val files = Executors.newSingleThreadExecutor()

    private val net = Executors.newSingleThreadExecutor()
    private val client = LinkClient()
    private val main = Handler(Looper.getMainLooper())
    private var polling = false
    private var busy = false
    /** Beta 0.51: schede mandate adesso, di cui dire l'esito; e chi aspetta il risultato di «Controlla». */
    private val watched = mutableSetOf<String>()
    private val checks = mutableListOf<() -> Unit>()
    private var again = false

    /** Raggiungibile all'ultimo tentativo. */
    var reachable = false
        private set
    var lastError = ""
        private set
    /** All'ultimo giro il PC non c'era ma il relay sì: le schede passano via internet. */
    var relayOk = false
        private set

    val deviceName: String get() = "${Build.MANUFACTURER.replaceFirstChar { it.uppercase() }} ${Build.MODEL}".trim()

    private val poll = object : Runnable {
        override fun run() {
            if (!polling) return
            sync()
            main.postDelayed(this, if (reachable) 5000 else 15000)
        }
    }

    fun startPolling() {
        if (polling || state.link == null) return
        polling = true
        main.post(poll)
    }

    fun stopPolling() {
        polling = false
        main.removeCallbacks(poll)
    }

    /** Abbina col codice del QR. done(ok, messaggio) arriva sul thread principale. */
    fun pair(code: String, done: (Boolean, String) -> Unit) {
        val p = LinkRules.parsePairingCode(code) ?: return done(false, "Questo non è un codice di VARCO per PC")
        val config = LinkConfig(p.pcId, p.name, p.hosts, p.port, LinkRules.b64u(p.secret),
            state.link?.takeIf { it.pcId == p.pcId }?.deviceId ?: LinkRules.newId(16))
        net.execute {
            val result = try {
                val host = client.findHost(config)
                if (host == null) Result.failure(Exception("PC non trovato: telefono e PC devono essere sulla stessa Wi-Fi, con VARCO aperto sul PC"))
                else {
                    val reply = client.post(config, host.first, host.second, "pair", JSONObject().put("name", deviceName))
                    config.lastHost = host.first
                    config.port = host.second
                    Result.success(reply)
                }
            } catch (e: Exception) { Result.failure(e) }
            main.post {
                result.onSuccess { reply ->
                    applyPcInfo(config, reply)
                    state.link = config
                    // Schede rimaste in coda da un abbinamento precedente: partono al primo giro.
                    reachable = true
                    lastError = ""
                    listener.onLinkChanged()
                    done(true, "Collegato a ${config.pcName}")
                    startPolling()
                }.onFailure { done(false, message(it)) }
            }
        }
    }

    /** keepQueue: se è il PC a non riconoscerti più, le schede in coda aspettano il prossimo abbinamento. */
    fun unpair(tellPc: Boolean = true, keepQueue: Boolean = false) {
        val config = state.link ?: return
        stopPolling()
        state.link = null
        if (!keepQueue) state.outbox.clear()
        reachable = false
        relayOk = false
        listener.onLinkChanged()
        if (tellPc) net.execute { try { if (config.lastHost.isNotEmpty()) client.post(config, config.lastHost, config.port, "unpair", JSONObject()) } catch (_: Exception) { } }
    }

    /** Mette una scheda in coda e prova subito a mandarla. */
    fun send(tab: OutTab) {
        state.outbox += tab
        watched += tab.id
        listener.onLinkChanged()
        sync()
    }

    /** Beta 0.51: un giro adesso, e done quando è finito (reachable, relayOk e lastError dicono com'è andata). */
    fun check(done: () -> Unit) {
        if (state.link == null) return done()
        checks += done
        sync()
    }

    /** Un giro: trova il PC, prende le schede che ti ha mandato, manda quelle in coda. Fuori casa, lo stesso via relay. */
    fun sync() {
        val config = state.link ?: return
        // Un giro è già in corso e non conosce la scheda appena aggiunta: ne parte subito un altro dopo.
        if (busy) { if (watched.isNotEmpty() || checks.isNotEmpty()) again = true; return }
        busy = true
        val watching = watched.toSet()
        val checking = checks.toList()
        val outbox = state.outbox.toList()
        // Fotografia degli elenchi, presa qui sul thread principale; si mandano solo se serve.
        val bookmarks = state.bookmarks.toList()
        val passwords = vault.entries.toList()
        val bmRev = state.bmRev
        val pwRev = state.pwRev
        val knownSign = tabsSign
        net.execute {
            var newTabs: List<PcTab>? = null
            var newSign = ""
            var host: Pair<String, Int>? = null
            var reply: JSONObject? = null
            var synced: SyncResult? = null
            val sent = mutableListOf<OutTab>()
            val refused = mutableListOf<OutTab>()
            val tooLong = mutableListOf<OutTab>()
            val incoming = mutableListOf<JSONObject>()
            var viaRelay = false
            var relaySince = ""
            var error = ""
            var unknown = false
            try {
                host = client.findHost(config)
                if (host != null) {
                    reply = client.post(config, host.first, host.second, "hello", JSONObject().put("name", deviceName))
                    val inbox = reply.optJSONArray("inbox")
                    if (inbox != null && inbox.length() > 0) {
                        val ids = JSONArray()
                        for (i in 0 until inbox.length()) {
                            incoming += inbox.getJSONObject(i)
                            ids.put(inbox.getJSONObject(i).optString("id"))
                        }
                        client.post(config, host.first, host.second, "ack", JSONObject().put("ids", ids))
                    }
                    newSign = reply.optString("tabsSign")
                    if (newSign.isNotEmpty() && newSign != knownSign) {
                        val r = client.post(config, host.first, host.second, "pctabs", JSONObject())
                        newTabs = r.optJSONArray("tabs")?.let { a ->
                            (0 until a.length()).mapNotNull { a.optJSONObject(it) }.map { PcTab(it.optString("url"), it.optString("title"), it.optString("workspace")) }
                                .filter { UrlRules.isWebUrl(it.url) }
                        } ?: emptyList()
                    }
                    for (t in outbox) {
                        val r = client.post(config, host.first, host.second, "tab", tabFields(t))
                        if (r.optBoolean("ok", true)) sent += t else refused += t
                    }
                    reply.optJSONObject("sync")?.let { s ->
                        val pwOn = !s.isNull("pw")
                        val needBm = s.optString("bm") != config.syncBm || bmRev != config.sentBmRev
                        val needPw = pwOn && (s.optString("pw") != config.syncPw || pwRev != config.sentPwRev)
                        if (needBm || needPw) {
                            val fields = JSONObject().put("bookmarks", SyncRules.bookmarksToJson(bookmarks))
                            if (needPw) fields.put("passwords", SyncRules.passwordsToJson(passwords))
                            val r = client.post(config, host.first, host.second, "sync", fields)
                            val after = r.optJSONObject("sync")
                            synced = SyncResult(
                                if (r.has("bookmarks")) SyncRules.bookmarksFromJson(r.optJSONArray("bookmarks")) else null,
                                if (r.has("passwords")) SyncRules.passwordsFromJson(r.optJSONArray("passwords")) else null,
                                after?.optString("bm") ?: "", after?.takeIf { !it.isNull("pw") }?.optString("pw"), bmRev, pwRev)
                        }
                    }
                } else if (config.relay.isNotEmpty()) {
                    viaRelay = true
                    val secret = LinkRules.fromB64u(config.secret)
                    val key = LinkRules.deriveKey(secret)
                    val topics = LinkRules.relayTopics(secret)
                    for (t in outbox) {
                        val body = LinkRules.relayBody(config.deviceId,
                            LinkRules.seal(key, config.deviceId, LinkRules.message("tab", tabFields(t).put("name", deviceName)).toString()))
                        if (body == null) { tooLong += t; continue }
                        client.publish(config.relay, topics.pc, body)
                        sent += t
                    }
                    val now = System.currentTimeMillis()
                    for (m in client.poll(config.relay, topics.phone, config.relaySince.ifEmpty { "12h" })) {
                        relaySince = m.id
                        val env = runCatching { JSONObject(m.text) }.getOrNull() ?: continue
                        if (env.optString("d") != config.deviceId) continue
                        val msg = LinkRules.open(key, config.deviceId, env.optString("n"), env.optString("c"))?.let { runCatching { JSONObject(it) }.getOrNull() } ?: continue
                        val t = msg.optLong("t")
                        if (now - t > LinkRules.RELAY_MAX_AGE_MS || t - now > 10 * 60 * 1000L) continue
                        if (msg.optString("type") == "tab") msg.optJSONObject("tab")?.let(incoming::add)
                    }
                } else error = UNREACHABLE
            } catch (e: LinkClient.Unknown) { unknown = true; error = "Il PC non riconosce più questo telefono" }
            catch (e: Exception) { error = if (viaRelay && e is java.net.UnknownHostException) "Niente internet" else message(e) }
            val finalHost = host
            val finalReply = reply
            val finalSync = synced
            val finalTabs = newTabs
            val finalSign = newSign
            main.post {
                busy = false
                val current = state.link
                if (current == null || current.pcId != config.pcId) { checks.clear(); watched.clear(); again = false; return@post }
                checks.removeAll(checking)
                if (unknown) { watched.clear(); checks.clear(); unpair(tellPc = false, keepQueue = true); listener.onUnpaired("Il PC non riconosce più questo telefono: ricollegalo dalle Impostazioni di VARCO sul PC."); return@post }
                val wasReachable = reachable
                val wasRelay = relayOk
                val wasError = lastError
                reachable = finalHost != null && error.isEmpty()
                relayOk = viaRelay && error.isEmpty()
                lastError = error
                if (finalHost != null) { current.lastHost = finalHost.first; current.port = finalHost.second }
                if (relaySince.isNotEmpty()) current.relaySince = relaySince
                if (finalReply != null) {
                    val look = current.pcTheme to current.pcMode
                    applyPcInfo(current, finalReply)
                    current.lastContact = System.currentTimeMillis()
                    if (look != (current.pcTheme to current.pcMode)) listener.onPcLook()
                }
                if (finalTabs != null) { pcTabs = finalTabs; tabsSign = finalSign; listener.onPcTabs() }
                if (finalSync != null) {
                    // Si fonde con quello che c'è adesso: se nel frattempo hai cambiato qualcosa, non si perde.
                    val bmChanged = finalSync.bookmarks != null && run {
                        val before = state.bookmarks.toList()
                        state.applyBookmarks(SyncRules.mergeBookmarks(state.bookmarks, finalSync.bookmarks))
                        current.syncBm = finalSync.bm
                        current.sentBmRev = finalSync.bmRev
                        before != state.bookmarks
                    }
                    val pwChanged = finalSync.passwords != null && run {
                        val before = vault.entries.map { it.copy(used = 0) }
                        vault.merge(finalSync.passwords)
                        current.syncPw = finalSync.pw ?: ""
                        current.sentPwRev = finalSync.pwRev
                        before != vault.entries.map { it.copy(used = 0) }
                    }
                    listener.onSynced(bmChanged, pwChanged)
                }
                // Beta 0.53: testi e file offerti dal PC (solo dalla rete di casa).
                val newItems = incoming.filter { it.has("kind") && it.optString("id").let { id -> id.isNotEmpty() && id !in state.seenIncoming } }
                newItems.forEach { state.seenIncoming += it.optString("id") }
                newItems.filter { it.optString("kind") == "text" }.map { it.optString("text") }.filter { it.isNotBlank() }.takeIf { it.isNotEmpty() }?.let(listener::onIncomingText)
                newItems.filter { it.optString("kind") == "file" }.map { FileOffer(it.optString("id"), it.optString("name").ifBlank { "file" }, it.optLong("size")) }
                    .takeIf { it.isNotEmpty() }?.let(listener::onFileOffers)
                incoming.removeAll { it.has("kind") }
                // La stessa scheda può arrivare due volte (dalla rete di casa e dal relay): si apre una volta sola.
                val fresh = incoming.map {
                    Incoming(it.optString("id"), it.optString("url"), it.optString("title"), it.optDouble("scroll", 0.0), it.optDouble("time", 0.0))
                }.filter { UrlRules.isWebUrl(it.url) && (it.id.isEmpty() || it.id !in state.seenIncoming) }.distinctBy { it.id.ifEmpty { it.url } }
                if (fresh.isNotEmpty()) {
                    fresh.forEach { if (it.id.isNotEmpty()) state.seenIncoming += it.id }
                    while (state.seenIncoming.size > 200) state.seenIncoming.removeAt(0)
                    listener.onIncoming(fresh)
                }
                state.outbox.removeAll { t -> sent.any { it.id == t.id } || refused.any { it.id == t.id } }
                for (t in outbox) {
                    val ok = sent.any { it.id == t.id }
                    // Una scheda che era in coda da prima si racconta solo se è partita davvero.
                    if (t.id !in watching && !ok) continue
                    watched -= t.id
                    listener.onSendResult(t, when {
                        ok -> if (viaRelay) SendResult.RELAY else SendResult.PC
                        refused.any { it.id == t.id } -> SendResult.REFUSED
                        tooLong.any { it.id == t.id } -> SendResult.LATER
                        else -> SendResult.QUEUED
                    })
                }
                if (sent.isNotEmpty() || refused.isNotEmpty() || fresh.isNotEmpty() || finalSync != null || wasReachable != reachable || wasRelay != relayOk || wasError != lastError || finalReply != null || relaySince.isNotEmpty()) listener.onLinkChanged()
                checking.forEach { it() }
                if (again) { again = false; sync() }
            }
        }
    }

    /** La scheda come la vuole il PC: indirizzo, dove eri, e dove aprirla. */
    private fun tabFields(t: OutTab): JSONObject {
        val target = if (t.target.startsWith("ws:")) JSONObject().put("kind", "workspace").put("workspace", t.target.removePrefix("ws:"))
            else JSONObject().put("kind", t.target)
        return JSONObject()
            .put("tab", JSONObject().put("id", t.id).put("url", t.url).put("title", t.title).put("scroll", t.scroll).put("time", t.time))
            .put("target", target)
    }

    // ------------------------------------------------------------------ testo e file (Beta 0.53)

    /** Il PC sulla rete di casa, o un errore da dire. Solo dai thread di rete. */
    private fun homeHost(config: LinkConfig): Pair<String, Int> =
        client.findHost(config) ?: throw Exception("Il PC non è sulla Wi-Fi di casa: testo e file passano solo lì")

    /** Un testo per il PC. done(errore o null) sul thread principale. */
    fun sendText(text: String, done: (String?) -> Unit) {
        val config = state.link ?: return done("Telefono non collegato al PC")
        files.execute {
            val error = try {
                val h = homeHost(config)
                val r = client.post(config, h.first, h.second, "text", JSONObject().put("text", text.take(LinkRules.MAX_TEXT)).put("name", deviceName))
                if (r.optBoolean("ok", true)) null else r.optString("error", "Il PC non l’ha accettato")
            } catch (e: LinkClient.Unknown) { "Il PC non riconosce più questo telefono" } catch (e: Exception) { message(e) }
            main.post { done(error) }
        }
    }

    /**
     * File per il PC, uno dopo l'altro, a pezzi. open(f) dà il contenuto; progress(byte mandati, totale) e done(errore o null)
     * arrivano sul thread principale.
     */
    fun sendFiles(list: List<PhoneFile>, open: (PhoneFile) -> java.io.InputStream, progress: (Long, Long) -> Unit, done: (String?) -> Unit) {
        val config = state.link ?: return done("Telefono non collegato al PC")
        val total = list.sumOf { it.size }
        files.execute {
            var sent = 0L
            val error = try {
                val h = homeHost(config)
                for (f in list) {
                    if (f.size > LinkRules.MAX_FILE) throw Exception("${f.name} è troppo grande (massimo 200 MB)")
                    val id = LinkRules.newId()
                    val count = maxOf(1, ((f.size + LinkRules.FILE_CHUNK - 1) / LinkRules.FILE_CHUNK).toInt())
                    open(f).use { input ->
                        for (i in 0 until count) {
                            val len = if (i < count - 1) LinkRules.FILE_CHUNK else (f.size - LinkRules.FILE_CHUNK.toLong() * (count - 1)).toInt()
                            val buf = ByteArray(len)
                            var got = 0
                            while (got < len) { val n = input.read(buf, got, len - got); if (n < 0) throw Exception("${f.name} è cambiato mentre lo mandavo"); got += n }
                            val chunk = JSONObject().put("id", id).put("name", f.name).put("mime", f.mime).put("size", f.size).put("index", i).put("count", count)
                                .put("data", java.util.Base64.getEncoder().encodeToString(buf))
                            val r = client.post(config, h.first, h.second, "file", JSONObject().put("file", chunk), slow = true)
                            if (!r.optBoolean("ok", true)) throw Exception(r.optString("error", "Il PC non l’ha accettato"))
                            sent += len
                            val now = sent
                            main.post { progress(now, total) }
                        }
                    }
                }
                null
            } catch (e: LinkClient.Unknown) { "Il PC non riconosce più questo telefono" } catch (e: Exception) { message(e) }
            main.post { done(error) }
        }
    }

    /** Scarica un file offerto dal PC dentro out. done(errore o null) sul thread principale. */
    fun fetchFile(offer: FileOffer, out: () -> java.io.OutputStream, progress: (Long, Long) -> Unit, done: (String?) -> Unit) {
        val config = state.link ?: return done("Telefono non collegato al PC")
        files.execute {
            val error = try {
                val h = homeHost(config)
                val count = maxOf(1, ((offer.size + LinkRules.FILE_CHUNK - 1) / LinkRules.FILE_CHUNK).toInt())
                var got = 0L
                out().use { sink ->
                    for (i in 0 until count) {
                        val r = client.post(config, h.first, h.second, "fileget", JSONObject().put("fileId", offer.id).put("index", i), slow = true)
                        if (!r.optBoolean("ok", true)) throw Exception(r.optString("error", "Il PC non lo manda"))
                        val data = java.util.Base64.getDecoder().decode(r.optString("data"))
                        sink.write(data)
                        got += data.size
                        val now = got
                        main.post { progress(now, offer.size) }
                    }
                }
                if (got != offer.size) throw Exception("Il file è arrivato a metà")
                null
            } catch (e: LinkClient.Unknown) { "Il PC non riconosce più questo telefono" } catch (e: Exception) { message(e) }
            main.post { done(error) }
        }
    }

    private fun applyPcInfo(config: LinkConfig, reply: JSONObject) {
        reply.optJSONObject("look")?.let { l ->
            l.optString("theme").takeIf { it.isNotBlank() }?.let { config.pcTheme = it }
            l.optString("mode").takeIf { it in Themes.MODES }?.let { config.pcMode = it }
        }
        reply.optJSONObject("pc")?.optString("name")?.takeIf { it.isNotBlank() }?.let { config.pcName = it }
        if (reply.has("relay")) config.relay = reply.optString("relay").takeIf { it.startsWith("https://") } ?: ""
        reply.optJSONArray("workspaces")?.let { a ->
            config.workspaces = (0 until a.length()).mapNotNull { a.optJSONObject(it) }.map { w ->
                val hex = w.optString("color")
                w.optString("name") to (if (hex.matches(Regex("#[0-9a-fA-F]{6}"))) (0xFF000000.toInt() or hex.substring(1).toInt(16)) else null)
            }.filter { it.first.isNotBlank() }
        }
    }

    private fun message(e: Throwable): String = when (e) {
        is LinkClient.Unknown -> "Codice scaduto o non valido: mostra un QR nuovo sul PC"
        is SocketTimeoutException -> "Il PC non risponde"
        is java.net.ConnectException -> UNREACHABLE
        else -> e.message ?: "Errore di rete"
    }

    companion object { const val UNREACHABLE = "Non raggiungibile: apri VARCO sul PC, sulla stessa Wi-Fi" }
}
