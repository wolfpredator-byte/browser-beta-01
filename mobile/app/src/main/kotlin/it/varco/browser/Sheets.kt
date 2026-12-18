package it.varco.browser

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.graphics.drawable.GradientDrawable
import android.os.PersistableBundle
import android.text.Editable
import android.text.InputType
import android.text.TextWatcher
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.inputmethod.EditorInfo
import android.widget.EditText
import android.widget.HorizontalScrollView
import android.widget.LinearLayout

/** Beta 0.51: i pannelli che salgono dal basso. Uno alla volta; si chiudono con Indietro, con la X o toccando fuori. */
class Sheets(private val m: MainActivity) {
    private val ui get() = m.ui
    private val state get() = m.state
    private val pages get() = m.pages
    private fun dp(v: Int) = ui.dp(v)

    // ------------------------------------------------------------------ mattoncini

    private fun head(title: String, sub: String? = null) = ui.row().apply {
        setPadding(dp(12), dp(4), 0, dp(4))
        minimumHeight = dp(54)
        addView(ui.column(ui.line(title, 16f, bold = true)).apply {
            if (!sub.isNullOrEmpty()) addView(ui.line(sub, 13f, ui.c.muted).apply { setPadding(0, dp(4), 0, 0) })
        }, ui.lp(0, ui.WRAP, 1f))
        addView(ui.iconButton(R.drawable.ic_close, "Chiudi") { m.closeSheet() })
    }

    /** Testata fissa e righe che scorrono: così non si taglia niente in orizzontale o con il testo grande. */
    private fun show(title: String, sub: String? = null, above: View? = null, rows: List<View>, focus: EditText? = null) {
        val content = ui.column(head(title, sub))
        if (above != null) content.addView(above)
        content.addView(ui.scroll(ui.column(*rows.toTypedArray())), ui.lp(ui.MATCH, ui.WRAP, 1f))
        m.openSheet(content, title, focus)
    }

    private fun dotLead(color: Int?) = ui.row(ui.dot(color ?: ui.c.dim, 11), gravity = Gravity.CENTER).apply { layoutParams = ui.lp(dp(21), dp(21)) }

    /** Chiude il pannello, poi fa la cosa. */
    private fun then(run: () -> Unit): (View) -> Unit = { m.closeSheet(); run() }

    internal fun siteLead(url: String, name: String): View =
        if (url == UrlRules.HOME) ui.row(ui.icon(R.drawable.ic_home, 16), gravity = Gravity.CENTER).apply {
            background = ui.round(ui.c.rowHover, 8f)
            layoutParams = ui.lp(dp(28), dp(28))
        } else ui.favicon(pages.siteIcons.of(url), UrlRules.displayHost(url).ifEmpty { name })

    internal fun strip(chips: List<View>) = HorizontalScrollView(m).apply {
        isHorizontalScrollBarEnabled = false
        addView(ui.row(*chips.toTypedArray()).apply { setPadding(dp(2), dp(4), dp(2), dp(4)) })
    }

    // ------------------------------------------------------------------ menu

    private fun desktop(on: Boolean) {
        state.settings.desktopSite = on
        pages.applySettings()
        m.scheduleSave()
    }

    private fun forward(tab: Tab) {
        pages.errors.remove(tab.id)
        pages.viewOf(tab.id)?.goForward()
        m.show()
    }

    fun menu() {
        val tab = state.current() ?: return
        val view = pages.viewOf(tab.id)
        val onPage = tab.url != UrlRules.HOME
        val starred = onPage && state.isBookmarked(tab.url)
        fun quick(res: Int, desc: String, enabled: Boolean, tint: Int = ui.c.text, run: () -> Unit) = ui.iconButton(res, desc, tint, onClick = then(run)).apply {
            alpha = if (enabled) 1f else .35f
            isEnabled = enabled
            layoutParams = ui.lp(0, dp(50), 1f)
        }
        val quickRow = ui.row(
            quick(R.drawable.ic_back, "Indietro", onPage && view?.canGoBack() == true) { m.handleBack() },
            quick(R.drawable.ic_forward, "Avanti", onPage && view?.canGoForward() == true) { forward(tab) },
            quick(if (starred) R.drawable.ic_bookmark_filled else R.drawable.ic_bookmark, if (starred) "Togli dai preferiti" else "Aggiungi ai preferiti", onPage,
                if (starred) ui.c.accentInk else ui.c.text) { m.toggleBookmark(tab) },
            quick(R.drawable.ic_share, "Condividi", onPage) { m.share(tab) },
            quick(R.drawable.ic_home, "Home", onPage) { m.goHome() },
            quick(R.drawable.ic_tab_new, "Nuova scheda", true) { m.newTab() },
        ).apply { setPadding(0, 0, 0, dp(6)) }
        val rows = mutableListOf<View>()
        if (state.link == null) rows += ui.item(R.drawable.ic_pc, "Collega il PC", strong = true) { m.openScreen(Screen.PAIR) }
        else if (onPage) rows += ui.item(R.drawable.ic_pc, "Manda al PC", value = if (m.link.reachable || m.link.relayOk) null else "parte dopo", strong = true) { send(tab) }
        if (onPage && view != null && pages.errors[tab.id] == null) rows += ui.item(R.drawable.ic_search, "Trova nella pagina", onClick = then { m.startFind() })
        if (onPage && state.settings.adblock) {
            val site = AdRules.siteOf(UrlRules.displayHost(tab.url))
            val n = pages.blocked[tab.id] ?: 0
            rows += ui.toggle(R.drawable.ic_shield, "Blocca annunci", if (site in state.adOff) "Spento su $site" else if (n > 0) "$site · $n richieste fermate" else "Su $site",
                on = site !in state.adOff) { on ->
                if (on) state.adOff -= site else state.adOff += site
                m.ads.offSites = state.adOff.toSet()
                m.scheduleSave()
                m.handler.postDelayed({ m.closeSheet(); m.reloadCurrent() }, 220)
            }
        }
        if (onPage) rows += ui.toggle(R.drawable.ic_phone, "Versione desktop", on = state.settings.desktopSite) { on ->
            desktop(on)
            // Un attimo per vedere l'interruttore muoversi, poi la pagina si ricarica.
            m.handler.postDelayed({ m.closeSheet(); m.reloadCurrent() }, 220)
        }
        if (rows.isNotEmpty()) rows += ui.divider()
        // Beta 0.55: incognito.
        if (state.isIncognito()) {
            rows += ui.item(R.drawable.ic_incognito, "Altra scheda in incognito", onClick = then { m.newIncognito() })
            rows += ui.item(R.drawable.ic_close, "Chiudi l’incognito", "Si cancellano pagine e cookie", onClick = then { m.closeIncognito() })
        } else rows += ui.item(R.drawable.ic_incognito, "Scheda in incognito", onClick = then { m.newIncognito() })
        rows += ui.item(R.drawable.ic_bookmarks, "Preferiti", value = state.liveBookmarks.size.takeIf { it > 0 }?.toString()) { m.openScreen(Screen.BOOKMARKS) }
        rows += ui.item(R.drawable.ic_history, "Cronologia") { m.openScreen(Screen.HISTORY) }
        rows += ui.item(R.drawable.ic_downloads, "Download") { m.openScreen(Screen.DOWNLOADS) }
        rows += ui.item(R.drawable.ic_file, "Apri un file…", onClick = then { m.pickFileToOpen() })
        if (state.link != null) rows += ui.item(R.drawable.ic_pc, "Il tuo PC", value = m.pcState()) { m.openScreen(Screen.PC) }
        rows += ui.item(R.drawable.ic_settings, "Impostazioni", value = m.newerVersion()?.let { "c’è la $it" }) { m.openScreen(Screen.SETTINGS) }
        show(tab.label(), if (onPage) UrlRules.displayHost(tab.url) else state.workspace()?.name, quickRow, rows)
    }

    // ------------------------------------------------------------------ indirizzo e ricerca

    private class Hit(val lead: View, val title: String, val value: String?, val strong: Boolean = false, val run: () -> Unit)

    private fun lead(res: Int, strong: Boolean = false) = ui.icon(res, 21, if (strong) ui.c.accentInk else ui.c.muted)

    /** Il campo per scrivere: indirizzi, ricerche, scorciatoie «!yt». */
    private fun input(hint: String, text: String, onChange: (String) -> Unit) = ui.edit(hint, text).apply {
        setSelectAllOnFocus(true)
        inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
        imeOptions = EditorInfo.IME_ACTION_GO or EditorInfo.IME_FLAG_NO_EXTRACT_UI
        addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun afterTextChanged(s: Editable?) = onChange(s?.toString().orEmpty())
        })
        setOnEditorActionListener { v, action, event ->
            val enter = action == EditorInfo.IME_ACTION_GO || (event?.keyCode == KeyEvent.KEYCODE_ENTER && event.action == KeyEvent.ACTION_DOWN)
            if (enter && v.text.isNotBlank()) m.navigate(v.text.toString())
            enter
        }
    }

    private fun fill(list: LinearLayout, hits: List<Hit>, note: String?) {
        list.removeAllViews()
        for (h in hits) list.addView(ui.item(h.lead, h.title, value = h.value, strong = h.strong, onClick = then(h.run)))
        if (hits.isEmpty() && note != null) list.addView(ui.note(note))
    }

    fun edit(initial: String) {
        val list = ui.column()
        var typed = false
        fun refresh(q: String) = fill(list, if (typed && q.isNotBlank()) hits(q) else start(),
            "Scrivi un indirizzo o una ricerca. Funzionano anche le scorciatoie: «!yt gatti» cerca su YouTube.")
        val field = input("Cerca o scrivi un indirizzo", initial) { typed = true; refresh(it) }
        refresh("")
        val content = ui.column()
        content.addView(ui.scroll(list), ui.lp(ui.MATCH, ui.WRAP, 1f))
        content.addView(ui.field(field, ui.iconButton(R.drawable.ic_close, "Annulla") { m.closeSheet() }), ui.lp(ui.MATCH, ui.WRAP).apply { topMargin = dp(6) })
        m.openSheet(content, "Cerca o scrivi un indirizzo", field)
    }

    /** Campo vuoto: il link copiato e qualche preferito. */
    private fun start(): List<Hit> {
        val out = mutableListOf<Hit>()
        if (m.hasCopiedLink()) out += Hit(lead(R.drawable.ic_copy, true), "Apri il link copiato", null, strong = true) { m.openCopiedLink() }
        for (b in state.liveBookmarks.take(4)) out += Hit(siteLead(b.url, b.label()), b.label(), UrlRules.displayHost(b.url)) { m.navigate(b.url) }
        // Beta 0.52: le ultime pagine viste, tranne quella aperta e i preferiti già in elenco.
        val shown = state.liveBookmarks.take(4).map { it.url }.toSet() + (state.current()?.url ?: "")
        for (v in HistoryRules.suggest(state.history.filter { it.url !in shown }, "", 3))
            out += Hit(lead(R.drawable.ic_clock), v.title.ifBlank { UrlRules.displayHost(v.url) }, UrlRules.displayHost(v.url)) { m.navigate(v.url) }
        return out
    }

    /** Cosa proporre mentre scrivi: la scorciatoia (!yt), le schede già aperte, i preferiti, e cerca o vai. */
    private fun hits(text: String): List<Hit> {
        val q = text.trim()
        val low = q.lowercase()
        val out = mutableListOf<Hit>()
        val bang = UrlRules.bangFor(q)
        if (bang != null) out += Hit(lead(R.drawable.ic_search), "Cerca su ${bang.label}: ${bang.query}", "!${bang.key}") { m.navigate(q) }
        state.visibleTabs().filter { it.url != UrlRules.HOME && it.id != state.current()?.id && (it.title.lowercase().contains(low) || it.url.lowercase().contains(low)) }
            .take(2).forEach { t -> out += Hit(lead(R.drawable.ic_tabs), t.label(), "scheda aperta") { m.closeScreens(); m.select(t) } }
        state.liveBookmarks.filter { it.title.lowercase().contains(low) || it.url.lowercase().contains(low) }.take(2)
            .forEach { b -> out += Hit(lead(R.drawable.ic_bookmark), b.label(), UrlRules.displayHost(b.url)) { m.navigate(b.url) } }
        val known = out.size
        if (bang == null) HistoryRules.suggest(state.history.filter { v -> state.liveBookmarks.none { it.url == v.url } }, q, if (known >= 3) 1 else 3)
            .forEach { v -> out += Hit(lead(R.drawable.ic_clock), v.title.ifBlank { UrlRules.displayHost(v.url) }, UrlRules.displayHost(v.url)) { m.navigate(v.url) } }
        if (bang == null) {
            val isAddress = UrlRules.looksLikeAddress(q)
            if (isAddress) out += Hit(lead(R.drawable.ic_forward), q, "vai") { m.navigate(q) }
            out += Hit(lead(R.drawable.ic_search), "Cerca «$q»", UrlRules.SEARCH_ENGINES[state.settings.searchEngine]?.first) {
                m.navigate(if (isAddress) UrlRules.searchUrl(q, state.settings.searchEngine) else q)
            }
        }
        return out
    }

    // ------------------------------------------------------------------ pannello unico (come F1 sul PC)

    /** Opzione delle Impostazioni: schede, comandi, workspace e ricerca in un posto solo. focus = scrivi subito. */
    fun panel(initial: String = "", focus: Boolean = false) {
        val tab = state.current() ?: return
        val onPage = tab.url != UrlRules.HOME
        val list = ui.column()
        var typed = false
        val toPc: () -> Unit = { if (state.link == null) m.openScreen(Screen.PAIR) else send(tab) }
        val commands = listOfNotNull(
            if (onPage) Triple(R.drawable.ic_pc, "Manda al PC", toPc) else null,
            Triple(R.drawable.ic_bookmarks, "Preferiti") { m.openScreen(Screen.BOOKMARKS) },
            Triple(R.drawable.ic_history, "Cronologia") { m.openScreen(Screen.HISTORY) },
            Triple(R.drawable.ic_downloads, "Download") { m.openScreen(Screen.DOWNLOADS) },
            if (state.closed.isNotEmpty()) Triple(R.drawable.ic_tab_reopen, "Schede chiuse") { closedTabs() } else null,
            if (onPage) Triple(R.drawable.ic_search, "Trova nella pagina") { m.startFind() } else null,
            Triple(R.drawable.ic_pc, "Il tuo PC") { m.openScreen(Screen.PC) },
            Triple(R.drawable.ic_settings, "Impostazioni") { m.openScreen(Screen.SETTINGS) },
            Triple(R.drawable.ic_palette, "Tema") { m.openScreen(Screen.THEMES) },
            Triple(R.drawable.ic_tab_new, "Nuova scheda") { m.newTab() },
            Triple(R.drawable.ic_key, "Password") { m.openPasswords() },
            if (onPage) Triple(R.drawable.ic_home, "Home") { m.goHome() } else null,
        )
        fun refresh(q: String) {
            if (typed && q.isNotBlank()) {
                val low = q.trim().lowercase()
                fill(list, commands.filter { it.second.lowercase().contains(low) }.take(2).map { c -> Hit(lead(c.first), c.second, "comando", run = c.third) } + hits(q), null)
                return
            }
            if (focus) return fill(list, start(), null)
            list.removeAllViews()
            list.addView(ui.group("Schede aperte"))
            val tabs = state.tabsOf()
            // La scheda aperta e le vicine, nell'ordine in cui le vedi nella griglia.
            val from = (tabs.indexOf(tab).coerceAtLeast(0) - 2).coerceIn(0, maxOf(0, tabs.size - 6))
            for (t in tabs.drop(from).take(6)) list.addView(ui.item(siteLead(t.url, t.label()), t.label(), value = if (t.id == tab.id) "aperta" else null, onClick = then { m.select(t) }).apply {
                setOnLongClickListener { tabOptions(t); true }
            })
            list.addView(ui.item(R.drawable.ic_tabs, if (tabs.size > 6) "Tutte le ${tabs.size} schede" else "Tutte le schede") { m.openTabs() })
        }
        val field = input("Cerca schede, pagine, comandi", initial) { typed = true; refresh(it) }
        refresh("")
        val content = ui.column()
        content.addView(ui.scroll(list), ui.lp(ui.MATCH, ui.WRAP, 1f))
        if (onPage) {
            val starred = state.isBookmarked(tab.url)
            content.addView(strip(listOfNotNull(
                ui.chip("Manda al PC", res = R.drawable.ic_pc) { toPc() },
                ui.chip(if (starred) "Togli dai preferiti" else "Preferito", res = if (starred) R.drawable.ic_bookmark_filled else R.drawable.ic_bookmark, onClick = then { m.toggleBookmark(tab) }),
                ui.chip("Home", res = R.drawable.ic_home, onClick = then { m.goHome() }),
                if (pages.viewOf(tab.id) != null && pages.errors[tab.id] == null) ui.chip("Trova", res = R.drawable.ic_search, onClick = then { m.startFind() }) else null,
                if (pages.viewOf(tab.id)?.canGoForward() == true) ui.chip("Avanti", res = R.drawable.ic_forward, onClick = then { forward(tab) }) else null,
                ui.chip("Condividi", res = R.drawable.ic_share, onClick = then { m.share(tab) }),
                ui.chip("Versione desktop", res = R.drawable.ic_phone, selected = state.settings.desktopSite, onClick = then { desktop(!state.settings.desktopSite); m.reloadCurrent() }),
            )))
        }
        content.addView(strip(state.workspaces.map { ws ->
            wsChip(ws) { if (ws.id != state.activeWorkspace) { m.goWorkspace(ws.id); if (state.activeWorkspace == ws.id) panel() } }
        } + ui.chip("", res = R.drawable.ic_plus) { workspace(null) }.apply { contentDescription = "Nuovo workspace" }))
        content.addView(ui.field(field, ui.iconButton(R.drawable.ic_tab_new, "Nuova scheda") { m.newTab() }, ui.iconButton(R.drawable.ic_settings, "Impostazioni") { m.openScreen(Screen.SETTINGS) }),
            ui.lp(ui.MATCH, ui.WRAP).apply { topMargin = dp(4) })
        // Senza questo il campo prenderebbe il fuoco da solo.
        content.isFocusableInTouchMode = true
        m.openSheet(content, "Schede e comandi", if (focus) field else null)
        if (!focus) content.requestFocus()
    }

    // ------------------------------------------------------------------ manda al PC

    /** Scegli dove si apre sul PC. L'ultima scelta sta in cima. */
    fun send(tab: Tab) {
        val pc = state.link ?: return m.openScreen(Screen.PAIR)
        val rows = mutableListOf<View>()
        fun last(target: String) = if (target == pc.lastTarget) "ultima scelta" else null
        fun place(name: String, color: Int?) = "ws:$name".let { ui.item(dotLead(color), name, value = last(it), strong = it == pc.lastTarget, onClick = then { m.sendToPc(tab, it) }) }
        val (first, others) = pc.workspaces.partition { "ws:${it.first}" == pc.lastTarget }
        for ((name, color) in first) rows += place(name, color)
        for ((target, icon, text) in listOf(
            Triple("tab", R.drawable.ic_tab_new, "Scheda nuova"), Triple("window", R.drawable.ic_external, "Finestra nuova"), Triple("ask", R.drawable.ic_info, "Chiedi sul PC"),
        ).sortedByDescending { it.first == pc.lastTarget })
            rows += ui.item(icon, text, value = last(target), strong = target == pc.lastTarget, onClick = then { m.sendToPc(tab, target) })
        if (others.isNotEmpty()) rows += ui.group("In un workspace del PC")
        for ((name, color) in others) rows += place(name, color)
        rows += ui.note("Tieni premuto il pulsante ${if (state.settings.bar == "pannello") "in basso a destra" else "del menu"} per mandarla subito con l’ultima scelta.")
        show("Manda a ${pc.pcName}", tab.label(), rows = rows)
    }

    // ------------------------------------------------------------------ tenere premuto (Beta 0.52)

    /** Link, immagine o tutti e due (un'immagine dentro un link). */
    fun longPress(tab: Tab, link: String?, image: String?) {
        val webLink = link?.takeIf(UrlRules::isWebUrl)
        val webImage = image?.takeIf(UrlRules::isWebUrl)
        val rows = mutableListOf<View>()
        if (webLink != null) {
            rows += ui.item(R.drawable.ic_tab_new, "Apri in una scheda dietro", onClick = then { m.openBehind(webLink) })
            val pc = state.link
            rows += if (pc != null) ui.item(R.drawable.ic_pc, "Manda al PC", value = m.targetLabel(pc.lastTarget), strong = true, onClick = then { m.sendUrlToPc(webLink) })
                else ui.item(R.drawable.ic_pc, "Collega il PC per mandarlo", onClick = then { m.openScreen(Screen.PAIR) })
            rows += ui.item(R.drawable.ic_copy, "Copia il link", onClick = then { m.copyText("link", webLink, "Link copiato") })
            rows += ui.item(R.drawable.ic_share, "Condividi il link", onClick = then { m.shareText(webLink) })
        }
        if (webImage != null) {
            if (rows.isNotEmpty()) rows += ui.group("Immagine")
            rows += ui.item(R.drawable.ic_image, "Apri l’immagine dietro", onClick = then { m.openBehind(webImage) })
            rows += ui.item(R.drawable.ic_downloads, "Scarica l’immagine", onClick = then { pages.download(webImage, mime = null, incognito = state.isIncognito()) })
            rows += ui.item(R.drawable.ic_copy, "Copia l’indirizzo dell’immagine", onClick = then { m.copyText("immagine", webImage, "Indirizzo copiato") })
        } else if (image != null && webLink == null) {
            rows += ui.note("Questa immagine è dentro la pagina e non ha un indirizzo: non si può aprire né scaricare da qui.")
        }
        if (rows.isEmpty()) return
        val title = when {
            webLink != null -> UrlRules.displayHost(webLink)
            else -> "Immagine"
        }
        show(title, (webLink ?: webImage)?.let { it.removePrefix("https://").removePrefix("http://").take(80) }, rows = rows)
    }

    // ------------------------------------------------------------------ permessi dei siti (Beta 0.52)

    /**
     * La domanda di un sito: Consenti / Non consentire, con «Ricorda per questo sito» acceso.
     * Chiudere il pannello vuol dire no, senza ricordarlo. Restituisce come toglierla se il sito smette di aspettare.
     */
    fun askPermission(origin: String, kinds: List<String>, answer: (allow: Boolean, remember: Boolean) -> Unit): () -> Unit {
        val host = SyncRules.hostOf(origin)
        var remember = true
        var answered = false
        val reply = { allow: Boolean, rem: Boolean -> if (!answered) { answered = true; answer(allow, rem) } }
        val icon = permIcon(kinds.first())
        val rows = listOf(
            ui.row(ui.icon(icon, 22, ui.c.accentInk).apply { (layoutParams as LinearLayout.LayoutParams).marginEnd = dp(14) },
                ui.label("$host vuole usare ${PermRules.sentence(kinds)}.", 15.5f).apply { setLineSpacing(0f, 1.25f); layoutParams = ui.lp(0, ui.WRAP, 1f) }).apply { setPadding(dp(14), dp(6), dp(12), dp(8)) },
            ui.toggle(R.drawable.ic_check, "Ricorda per questo sito", "Si cambia nelle Impostazioni", on = true) { remember = it },
            ui.row().apply {
                setPadding(dp(4), dp(12), dp(4), dp(4))
                addView(View(m), ui.lp(0, 1, 1f))
                addView(ui.button("Non consentire") { reply(false, remember); m.closeSheet() })
                addView(ui.button("Consenti", primary = true) { reply(true, remember); m.closeSheet() }, ui.lp(ui.WRAP, ui.WRAP).apply { marginStart = dp(8) })
            },
        )
        val content = ui.column(head(kinds.mapIndexed { i, k -> if (i == 0) PermRules.name(k) else PermRules.name(k).lowercase() }.joinToString(" e "), host))
        content.addView(ui.scroll(ui.column(*rows.toTypedArray())), ui.lp(ui.MATCH, ui.WRAP, 1f))
        m.openSheet(content, "Permesso per $host", onClose = { reply(false, false) })
        return { if (!answered) { answered = true; if (content.isAttachedToWindow) m.closeSheet() } }
    }

    internal fun permIcon(kind: String) = when (kind) { "camera" -> R.drawable.ic_camera; "mic" -> R.drawable.ic_mic; else -> R.drawable.ic_location }

    // ------------------------------------------------------------------ schede chiuse, cronologia e download (Beta 0.52)

    fun closedTabs() {
        if (state.closed.isEmpty()) return m.say("Nessuna scheda chiusa di recente")
        val rows = state.closed.take(15).map { c ->
            val ws = state.workspace(c.workspace)
            ui.item(siteLead(c.url, c.title), c.title.ifBlank { UrlRules.displayHost(c.url) },
                UrlRules.displayHost(c.url) + if (ws != null && ws.id != state.activeWorkspace) " · ${ws.name}" else "", onClick = then { m.reopen(c) })
        }.toMutableList<View>()
        rows += ui.item(R.drawable.ic_trash, "Dimentica queste schede", onClick = then { state.closed.clear(); m.scheduleSave(); m.refreshScreen() })
        show("Schede chiuse", "Si riaprono dove erano", rows = rows)
    }

    fun visitOptions(v: Visit) {
        val host = UrlRules.displayHost(v.url)
        show(v.title.ifBlank { host }, host, rows = listOf(
            ui.item(R.drawable.ic_tab_new, "Apri in una scheda dietro", onClick = then { m.openBehind(v.url) }),
            ui.item(R.drawable.ic_copy, "Copia il link", onClick = then { m.copyText("link", v.url, "Link copiato") }),
            ui.item(R.drawable.ic_close, "Togli dalla cronologia", onClick = then { HistoryRules.removeVisit(state.history, v); m.scheduleSave(); m.refreshScreen() }),
            ui.item(R.drawable.ic_trash, "Togli tutto $host", onClick = then { HistoryRules.removeSite(state.history, host); m.scheduleSave(); m.refreshScreen(); m.say("Tolte le pagine di $host") }),
        ))
    }

    fun clearHistory() {
        val now = System.currentTimeMillis()
        fun clear(from: Long, text: String) { HistoryRules.removeSince(state.history, from); m.scheduleSave(); m.refreshScreen(); m.say(text) }
        show("Cancella la cronologia", "Schede aperte, preferiti e password non si toccano", rows = listOf(
            ui.item(R.drawable.ic_clock, "Ultima ora", onClick = then { clear(now - 3600_000, "Tolta l’ultima ora") }),
            ui.item(R.drawable.ic_clock, "Oggi", onClick = then { clear(HistoryRules.startOfDay(now), "Tolta la cronologia di oggi") }),
            ui.item(R.drawable.ic_trash, "Tutta", onClick = { confirm("Cancellare tutta la cronologia?", "Le pagine viste non si recuperano.", "Cancella") {
                state.history.clear(); state.closed.clear(); m.scheduleSave(); m.refreshScreen(); m.say("Cronologia cancellata") } }),
        ))
    }

    fun downloadOptions(d: DownloadInfo) {
        val rows = mutableListOf<View>()
        if (d.done) rows += ui.item(R.drawable.ic_file, "Apri", onClick = then { m.openDownload(d) })
        if (d.done) rows += ui.item(R.drawable.ic_external, "Apri con un’altra app", onClick = then { m.openDownload(d, outside = true) })
        if (UrlRules.isWebUrl(d.url)) rows += ui.item(R.drawable.ic_copy, "Copia l’indirizzo", onClick = then { m.copyText("link", d.url, "Indirizzo copiato") })
        rows += ui.item(R.drawable.ic_close, "Togli dall’elenco", "Il file resta in Download", onClick = then { state.downloads.remove(d.id); m.scheduleSave(); m.refreshScreen() })
        rows += ui.item(R.drawable.ic_trash, if (d.running) "Annulla il download" else "Elimina il file", onClick = {
            confirm(if (d.running) "Annullare il download?" else "Eliminare ${d.title}?", if (d.running) "Ciò che è già arrivato si cancella." else "Il file si cancella dal telefono e non si recupera.", if (d.running) "Annulla il download" else "Elimina") {
                m.downloadManager.remove(d.id); state.downloads.remove(d.id); m.scheduleSave(); m.refreshScreen()
            }
        })
        show(d.title, d.sub(), rows = rows)
    }

    // ------------------------------------------------------------------ opzioni di schede, preferiti, workspace

    fun tabOptions(t: Tab) {
        val rows = mutableListOf<View>()
        val pc = state.link
        if (pc != null && t.url != UrlRules.HOME)
            rows += ui.item(R.drawable.ic_pc, "Manda al PC", value = m.targetLabel(pc.lastTarget), strong = true, onClick = then { m.sendToPc(t, pc.lastTarget) })
        for (ws in state.workspaces.filter { it.id != t.workspace && !it.incognito && !state.isIncognito(t.workspace) }) rows += ui.item(dotLead(ws.color), "Sposta in ${ws.name}", onClick = then {
            state.moveTab(t.id, ws.id); m.show(); m.refreshScreen(); m.say("Spostata in ${ws.name}")
        })
        if (state.tabsOf(t.workspace).size > 1) rows += ui.item(R.drawable.ic_tabs, "Chiudi le altre", onClick = then { m.closeAll(keep = t) })
        if (t.url != UrlRules.HOME || state.tabsOf(t.workspace).size > 1) rows += ui.item(R.drawable.ic_close, "Chiudi", onClick = then { m.closeTab(t.id) })
        if (rows.isEmpty()) return
        show(t.label(), UrlRules.displayHost(t.url).takeIf { t.url != UrlRules.HOME }, rows = rows)
    }

    fun bookmarkOptions(b: Bookmark) = show(b.label(), UrlRules.displayHost(b.url), rows = listOf(
        ui.item(R.drawable.ic_tab_new, "Apri in una scheda nuova") { m.newTab(b.url) },
        ui.item(R.drawable.ic_notes, "Cambia nome") { renameBookmark(b) },
        ui.item(R.drawable.ic_trash, "Togli dai preferiti", onClick = then { state.removeBookmark(b.url); bookmarksChanged(); m.say("Tolto dai preferiti") }),
    ))

    private fun bookmarksChanged() {
        m.scheduleSave(); m.link.sync()
        if (m.stack.isEmpty()) m.show() else m.refreshScreen()
    }

    private fun renameBookmark(b: Bookmark) {
        val name = ui.edit("Nome", b.title)
        show("Cambia nome", UrlRules.displayHost(b.url), rows = listOf(box(name), buttons("Salva") { state.renameBookmark(b.url, name.text.toString()); bookmarksChanged() }), focus = name)
    }

    private fun box(e: EditText) = ui.row().apply {
        background = ui.round(ui.c.row, 14f, ui.c.edge2)
        setPadding(dp(14), 0, dp(14), 0)
        addView(e, ui.lp(0, dp(50), 1f))
        layoutParams = ui.lp(ui.MATCH, ui.WRAP).apply { setMargins(dp(4), dp(4), dp(4), dp(4)) }
    }

    private fun buttons(yes: String, danger: Boolean = false, extra: View? = null, run: () -> Unit) = ui.row().apply {
        setPadding(dp(4), dp(12), dp(4), dp(4))
        if (extra != null) addView(extra)
        addView(View(m), ui.lp(0, 1, 1f))
        addView(ui.button("Annulla") { m.closeSheet() })
        addView(ui.button(yes, primary = !danger, danger = danger) { m.closeSheet(); run() }, ui.lp(ui.WRAP, ui.WRAP).apply { marginStart = dp(8) })
    }

    /** Una domanda prima di ciò che non si può annullare. */
    fun confirm(title: String, text: String, yes: String, run: () -> Unit) = show(title, rows = listOf(ui.note(text), buttons(yes, danger = true, run = run)))

    /**
     * Beta 0.55: il chip di un workspace (schede, pannello unico). Chi ha una password mostra il lucchetto e non dice
     * quante schede ha finché è chiuso; l'incognito ha la sua icona. Tenere premuto apre le opzioni.
     */
    fun wsChip(ws: Workspace, count: Int? = null, onClick: (View) -> Unit): View {
        val closed = state.isLocked(ws.id)
        val chip = when {
            ws.incognito -> ui.chip(ws.name, res = R.drawable.ic_incognito, selected = ws.id == state.activeWorkspace, count = count, onClick = onClick)
            ws.locked -> ui.chip(ws.name, res = R.drawable.ic_lock, selected = ws.id == state.activeWorkspace, count = if (closed) null else count, onClick = onClick)
            else -> ui.chip(ws.name, ws.color, selected = ws.id == state.activeWorkspace, count = count, onClick = onClick)
        }
        chip.contentDescription = when {
            ws.incognito -> "Incognito" + (count?.let { if (it == 1) ", una scheda" else ", $it schede" } ?: "")
            closed -> "Workspace ${ws.name}, protetto da password"
            else -> "Workspace ${ws.name}" + (count?.let { if (it == 1) ", una scheda" else ", $it schede" } ?: "")
        }
        chip.setOnLongClickListener {
            when {
                ws.incognito -> confirm("Chiudere l’incognito?", "Si chiudono tutte le schede in incognito e si cancellano cookie e dati dei siti.", "Chiudi") { m.closeIncognito() }
                closed -> m.unlockThen(ws.id) { workspace(ws) }
                else -> workspace(ws)
            }
            true
        }
        return chip
    }

    /** Beta 0.55: la password di un workspace chiuso (con l'impronta, se l'hai accesa). check dice l'errore, o null se è giusta. */
    fun unlock(ws: Workspace, check: (String) -> String?, bio: (() -> Unit)?) {
        val pw = secret("Password di «${ws.name}»")
        val note = ui.label("", 13.5f, ui.c.bad).apply { setPadding(dp(14), dp(6), dp(14), 0); visibility = View.GONE }
        val go = {
            val error = check(pw.text.toString())
            if (error != null) { note.text = error; note.visibility = View.VISIBLE; pw.setText("") }
        }
        pw.setOnEditorActionListener { _, _, _ -> go(); true }
        val forgot = ui.label("Ho dimenticato la password", 14f, ui.c.muted).apply {
            setPadding(dp(14), dp(14), dp(14), dp(14)); background = ui.pressable(0, 12f)
            setOnClickListener {
                val n = state.tabsOf(ws.id).count { it.url != UrlRules.HOME }
                confirm("Eliminare «${ws.name}»?", "La password non si può recuperare: nemmeno VARCO la conosce. Si può solo eliminare il workspace" +
                    (if (n == 0) "." else if (n == 1) " con la sua scheda." else " con le sue $n schede."), "Elimina") { m.forgetLocked(ws) }
            }
        }
        val row = ui.row().apply {
            setPadding(dp(4), dp(12), dp(4), dp(4))
            if (bio != null) addView(ui.button("Impronta") { bio() })
            addView(View(m), ui.lp(0, 1, 1f))
            addView(ui.button("Annulla") { m.closeSheet() })
            addView(ui.button("Apri", primary = true) { go() }, ui.lp(ui.WRAP, ui.WRAP).apply { marginStart = dp(8) })
        }
        show("«${ws.name}» è protetto", "Scrivi la password per aprirlo", rows = listOf(box(pw), note, row, forgot), focus = if (bio == null) pw else null)
        if (bio != null) m.handler.post { bio() }
    }

    /** Beta 0.55: mettere, cambiare o togliere la password di un workspace. */
    fun lockOptions(ws: Workspace) {
        val had = ws.locked
        val pw = secret(if (had) "Password nuova" else "Password")
        val again = secret("Ripeti la password")
        val note = ui.label("", 13.5f, ui.c.bad).apply { setPadding(dp(14), dp(6), dp(14), 0); visibility = View.GONE }
        var bio = ws.bio
        val canBio = m.hasStrongBiometric()
        val rows = mutableListOf<View>(ui.note("Serve per aprirlo ogni volta che torni in VARCO. Le sue pagine non vanno nella cronologia né fra le schede chiuse. " +
            "Se la dimentichi non si recupera: si può solo eliminare il workspace."), box(pw), box(again), note)
        if (canBio) rows += ui.toggle(R.drawable.ic_lock, "Anche con l’impronta", "Impronta o volto, non il PIN", on = bio) { bio = it }
        rows += ui.row().apply {
            setPadding(dp(4), dp(12), dp(4), dp(4))
            if (ws.locked) addView(ui.button("Togli la password", danger = true) { m.closeSheet(); m.setLock(ws, null, false); m.say("«${ws.name}» non ha più la password") })
            addView(View(m), ui.lp(0, 1, 1f))
            addView(ui.button("Annulla") { m.closeSheet() })
            addView(ui.button(if (ws.locked) "Cambia" else "Proteggi", primary = true) {
                val problem = LockRules.problem(pw.text.toString(), again.text.toString())
                if (problem != null) { note.text = problem; note.visibility = View.VISIBLE; return@button }
                m.closeSheet(); m.setLock(ws, pw.text.toString(), bio)
                m.say(if (!had) "«${ws.name}» è protetto da password" else "Password cambiata", R.drawable.ic_lock)
            }, ui.lp(ui.WRAP, ui.WRAP).apply { marginStart = dp(8) })
        }
        show(if (ws.locked) "Password di «${ws.name}»" else "Proteggi «${ws.name}»", rows = rows, focus = pw)
    }

    /** Un campo per una password: testo nascosto, niente suggerimenti della tastiera. */
    private fun secret(hint: String) = ui.edit(hint).apply {
        inputType = android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD
        typeface = android.graphics.Typeface.DEFAULT
        importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO
        imeOptions = android.view.inputmethod.EditorInfo.IME_ACTION_DONE
    }

    /** Nuovo workspace (ws = null) o modifica: nome, colore, elimina. */
    fun workspace(ws: Workspace?) {
        if (ws?.incognito == true) return confirm("Chiudere l’incognito?", "Si chiudono tutte le schede in incognito e si cancellano cookie e dati dei siti.", "Chiudi") { m.closeIncognito() }
        var color = ws?.color ?: Themes.WORKSPACE_COLORS.firstOrNull { c -> state.workspaces.none { it.color == c } } ?: Themes.WORKSPACE_COLORS[0]
        val name = ui.edit("Nome del workspace", ws?.name ?: "")
        val dots = ui.row()
        fun drawDots() {
            dots.removeAllViews()
            Themes.WORKSPACE_COLORS.forEachIndexed { i, c ->
                dots.addView(ui.row(View(m).apply {
                    background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(c); if (c == color) setStroke(dp(3), ui.c.text) }
                    layoutParams = ui.lp(dp(32), dp(32))
                }, gravity = Gravity.CENTER).apply {
                    contentDescription = "Colore ${i + 1}"
                    isSelected = c == color
                    setOnClickListener { color = c; drawDots() }
                }, ui.lp(dp(48), dp(48)))
            }
        }
        drawDots()
        val again = { if (m.stack.lastOrNull() == Screen.TABS) m.refreshScreen() else if (state.settings.bar == "pannello" && m.stack.isEmpty()) panel() }
        val delete = if (ws != null && state.workspaces.count { !it.incognito } > 1) ui.button("Elimina", danger = true) {
            val n = state.tabsOf(ws.id).count { it.url != UrlRules.HOME }
            val remove = { m.closeSheet(); state.deleteWorkspace(ws.id); m.show(); again() }
            if (n == 0) remove() else confirm("Eliminare ${ws.name}?", if (n == 1) "Si chiude anche la sua scheda." else "Si chiudono anche le sue $n schede.", "Elimina", remove)
        } else null
        // Beta 0.55: la password, solo se resta almeno un workspace libero.
        val lockRow = when {
            ws == null -> null
            ws.locked -> ui.item(R.drawable.ic_lock, "Password", "Protetto" + if (ws.bio) " · anche con l’impronta" else "") { lockOptions(ws) }
            state.canLock(ws.id) -> ui.item(R.drawable.ic_lock, "Proteggi con una password", "Per aprirlo serve la password") { lockOptions(ws) }
            else -> ui.item(R.drawable.ic_lock, "Proteggi con una password", "Serve almeno un altro workspace senza password")
        }
        show(if (ws == null) "Nuovo workspace" else "Modifica workspace", rows = listOfNotNull(box(name),
            HorizontalScrollView(m).apply { isHorizontalScrollBarEnabled = false; addView(dots); setPadding(0, dp(8), 0, 0) }, lockRow,
            buttons(if (ws == null) "Crea" else "Salva", extra = delete) {
                if (ws == null) {
                    val created = state.addWorkspace(name.text.toString())
                    created.color = color
                    state.activeWorkspace = created.id
                } else {
                    ws.name = name.text.toString().trim().ifEmpty { ws.name }.take(30)
                    ws.color = color
                }
                m.show(); again()
            }), focus = name)
    }

    // ------------------------------------------------------------------ scelte e password

    fun engines() = show("Motore di ricerca", rows = UrlRules.SEARCH_ENGINES.map { (key, v) ->
        val on = key == state.settings.searchEngine
        ui.item(if (on) ui.icon(R.drawable.ic_check, 21, ui.c.accentInk) else ui.space(21, 21), v.first, strong = on, onClick = then {
            state.settings.searchEngine = key
            m.show(); m.refreshScreen()
        }).apply { isSelected = on }
    })

    fun accounts(origin: String, list: List<PwEntry>, pick: (PwEntry) -> Unit) =
        show("Scegli un account", SyncRules.hostOf(origin), rows = list.map { a -> ui.item(R.drawable.ic_key, a.user(), onClick = then { pick(a) }) })

    fun password(e: PwEntry) {
        val host = SyncRules.hostOf(e.origin)
        val shown = ui.label("••••••••", 16f).apply { setPadding(dp(12), dp(4), dp(12), dp(12)); setTextIsSelectable(true) }
        val rows = mutableListOf<View>(shown,
            ui.item(R.drawable.ic_lock, "Mostra") { shown.text = e.password },
            ui.item(R.drawable.ic_copy, "Copia la password") { copy("password", e.password, secret = true); m.say("Password copiata") })
        if (e.username.isNotEmpty()) rows += ui.item(R.drawable.ic_copy, "Copia il nome utente") { copy("nome utente", e.username); m.say("Nome utente copiato") }
        rows += ui.item(R.drawable.ic_external, "Apri il sito") { m.newTab(e.origin) }
        rows += ui.item(R.drawable.ic_trash, "Elimina") {
            confirm("Eliminare la password di $host?", "È salvata solo su questo telefono: una volta eliminata non si recupera.", "Elimina") {
                m.vault.remove(e.origin, e.username)
                state.pwRev++
                m.scheduleSave(); m.link.sync(); m.refreshScreen(); m.say("Password eliminata")
            }
        }
        show(host, e.user(), rows = rows)
    }

    private fun copy(label: String, text: String, secret: Boolean = false) {
        val clip = ClipData.newPlainText(label, text)
        if (secret) clip.description.extras = PersistableBundle().apply { putBoolean("android.content.extra.IS_SENSITIVE", true) }
        (m.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(clip)
    }

    fun neverSites() = show("Siti per cui non chiedo", rows = m.vault.never.sorted().map { o ->
        ui.item(R.drawable.ic_key, SyncRules.hostOf(o), value = "Togli", onClick = then { m.vault.never -= o; m.vault.save(); m.refreshScreen() })
    })
}
