package it.varco.browser

import android.content.res.ColorStateList
import android.graphics.Matrix
import android.graphics.drawable.GradientDrawable
import android.text.Editable
import android.text.TextWatcher
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import kotlin.math.max

/** Beta 0.51: le pagine intere dell'interfaccia. build() ne costruisce una; MainActivity tiene la pila e lo scorrimento. */
class Screens(private val m: MainActivity) {
    private val ui get() = m.ui
    private val state get() = m.state
    private val pages get() = m.pages
    private val screenWidth get() = m.resources.displayMetrics.widthPixels
    private fun dp(v: Int) = ui.dp(v)

    /** Il testo cercato fra le schede. */
    var tabQuery = ""

    private val names = mapOf(Screen.TABS to "Schede", Screen.PC to "Il tuo PC", Screen.PAIR to "Collega il PC", Screen.SETTINGS to "Impostazioni",
        Screen.THEMES to "Tema", Screen.BOOKMARKS to "Preferiti", Screen.PASSWORDS to "Password", Screen.HISTORY to "Cronologia",
        Screen.DOWNLOADS to "Download", Screen.PERMISSIONS to "Permessi dei siti")

    /** Il testo cercato nella cronologia. */
    var historyQuery = ""

    fun build(screen: Screen): View = when (screen) {
        Screen.TABS -> tabs()
        Screen.PC -> if (state.link == null) pair() else pc()
        Screen.PAIR -> pair()
        Screen.SETTINGS -> settings()
        Screen.THEMES -> themes()
        Screen.BOOKMARKS -> bookmarks()
        Screen.PASSWORDS -> passwords()
        Screen.HISTORY -> history()
        Screen.DOWNLOADS -> downloads()
        Screen.PERMISSIONS -> permissions()
    }.apply { accessibilityPaneTitle = names[screen] }

    internal fun top(title: String, back: Boolean = true, vararg end: View) = ui.row().apply {
        setPadding(dp(if (back) 6 else 18), dp(6), dp(6), dp(6))
        minimumHeight = dp(60)
        if (back) addView(ui.iconButton(R.drawable.ic_back, "Indietro") { m.backScreen() }.apply { (layoutParams as LinearLayout.LayoutParams).marginEnd = dp(4) })
        addView(ui.line(title, 21f, bold = true).apply { isAccessibilityHeading = true }, ui.lp(0, ui.WRAP, 1f))
        end.forEach { addView(it) }
    }

    /** Titolo fisso, righe che scorrono. Su schermi larghi le righe non si allungano all'infinito. */
    private fun page(title: String, vararg rows: View?) = pageWith(top(title), *rows)

    private fun pageWith(head: View, vararg rows: View?) = ui.column(head).apply {
        val list = ui.column(*rows.filterNotNull().toTypedArray()).apply { setPadding(dp(8), 0, dp(8), dp(24)) }
        val side = max(0, (screenWidth - dp(680)) / 2)
        setPadding(side, 0, side, 0)
        addView(ui.scroll(list), ui.lp(ui.MATCH, 0, 1f))
    }

    // ------------------------------------------------------------------ schede e workspace

    private fun tabs(): View {
        val all = state.tabsOf()
        val chips = m.sheets.strip(state.workspaces.map { ws ->
            val n = state.tabsOf(ws.id).size
            ui.chip(ws.name, ws.color, selected = ws.id == state.activeWorkspace, count = n) {
                if (ws.id == state.activeWorkspace) m.sheets.workspace(ws)
                else { state.activeWorkspace = ws.id; tabQuery = ""; m.show(); m.refreshScreen() }
            }.apply {
                contentDescription = "Workspace ${ws.name}, " + if (n == 1) "una scheda" else "$n schede"
                setOnLongClickListener { m.sheets.workspace(ws); true }
            }
        } + ui.chip("", res = R.drawable.ic_plus) { m.sheets.workspace(null) }.apply { contentDescription = "Nuovo workspace" })
            .apply { setPadding(dp(12), 0, dp(12), dp(6)); clipToPadding = false }

        val grid = ui.column().apply { setPadding(dp(9), 0, dp(9), dp(12)) }
        val columns = max(2, screenWidth / dp(200))
        fun fill() {
            grid.removeAllViews()
            val q = tabQuery.trim().lowercase()
            val shown = all.filter { q.isEmpty() || it.label().lowercase().contains(q) || it.url.lowercase().contains(q) }
            shown.chunked(columns).forEach { line ->
                val r = ui.row()
                line.forEach { r.addView(card(it), cell()) }
                repeat(columns - line.size) { r.addView(View(m), cell()) }
                grid.addView(r)
            }
            if (shown.isEmpty()) grid.addView(ui.note("Nessuna scheda con questo testo."))
        }
        fill()
        val scroll = ui.scroll(grid)
        val reopen = if (state.closed.isNotEmpty()) ui.iconButton(R.drawable.ic_tab_reopen, "Schede chiuse di recente") { m.sheets.closedTabs() } else null
        val content = ui.column(top("Schede", back = false, *listOfNotNull(reopen, ui.iconButton(R.drawable.ic_close, "Torna alla pagina") { m.closeScreens() }).toTypedArray()), chips)
        if (all.size > 8) {
            val input = ui.edit("Cerca tra ${all.size} schede", tabQuery)
            input.addTextChangedListener(object : TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
                override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
                override fun afterTextChanged(s: Editable?) { tabQuery = s?.toString().orEmpty(); fill() }
            })
            content.addView(ui.field(input), ui.lp(ui.MATCH, ui.WRAP).apply { setMargins(dp(14), 0, dp(14), dp(8)) })
            // Senza questo il campo prenderebbe il fuoco da solo.
            content.isFocusableInTouchMode = true
        }
        content.addView(scroll, ui.lp(ui.MATCH, 0, 1f))
        content.addView(ui.row().apply {
            setPadding(dp(14), dp(8), dp(14), dp(12))
            addView(ui.button("Nuova scheda", primary = true) { m.newTab() }, ui.lp(0, ui.WRAP, 1f))
            if (all.any { it.url != UrlRules.HOME }) addView(ui.button("Chiudi tutte") { m.closeAll() }, ui.lp(ui.WRAP, ui.WRAP).apply { marginStart = dp(8) })
        })
        // Porta in vista la scheda aperta (se la pagina si sta solo ridisegnando, lo scorrimento di prima vince).
        val row = all.indexOf(state.current()) / columns
        if (row > 1) scroll.post { if (scroll.scrollY == 0 && tabQuery.isEmpty()) scroll.scrollTo(0, row * dp(CARD + 10) - dp(60)) }
        return content
    }

    private fun cell() = ui.lp(0, dp(CARD), 1f).apply { setMargins(dp(5), dp(5), dp(5), dp(5)) }

    private fun card(t: Tab): View {
        val c = ui.c
        val active = t.id == state.current()?.id
        val bmp = pages.thumbs[t.id].takeIf { pages.errors[t.id] == null }
        val body = FrameLayout(m).apply { setBackgroundColor(c.row) }
        when {
            t.url == UrlRules.HOME -> body.addView(ImageView(m).apply { scaleType = ImageView.ScaleType.CENTER_CROP; setImageBitmap(m.wallpaperThumb()) })
            bmp != null -> body.addView(ImageView(m).apply {
                setImageBitmap(bmp)
                // La miniatura riempie la larghezza partendo dall'alto della pagina.
                scaleType = ImageView.ScaleType.MATRIX
                addOnLayoutChangeListener { v, _, _, _, _, _, _, _, _ ->
                    val s = v.width.toFloat() / bmp.width.coerceAtLeast(1)
                    (v as ImageView).imageMatrix = Matrix().apply { setScale(s, s) }
                }
            })
            // Scheda mai vista da quando VARCO è aperto: l'icona del sito al posto della foto.
            else -> body.addView(ui.favicon(pages.siteIcons.of(t.url), UrlRules.displayHost(t.url), 44), FrameLayout.LayoutParams(dp(44), dp(44), Gravity.CENTER))
        }
        val head = ui.row().apply {
            setPadding(dp(12), 0, 0, 0)
            addView(ui.line(t.label(), 13f, bold = active), ui.lp(0, ui.WRAP, 1f))
            addView(ui.iconButton(R.drawable.ic_close, "Chiudi ${t.label()}", size = 15) { m.closeTab(t.id) }.apply { layoutParams = ui.lp(dp(46), dp(46)) })
        }
        return SwipeCard(m) { m.closeTab(t.id) }.apply {
            addView(head)
            addView(body, ui.lp(ui.MATCH, 0, 1f))
            background = ui.round(c.tile, 16f)
            // Il bordo sta in primo piano, sopra la miniatura: così si vede tutto intorno.
            foreground = ui.round(0, 16f, if (active) c.accentInk else c.edge2, if (active) 2f else 1f)
            ui.clip(this, 16f)
            contentDescription = t.label() + if (active) ", aperta" else ""
            setOnClickListener { m.closeScreens(); m.select(t) }
            setOnLongClickListener { m.sheets.tabOptions(t); true }
        }
    }

    // ------------------------------------------------------------------ il tuo PC

    private fun pc(): View {
        val pc = state.link!!
        val link = m.link
        val text = when {
            link.reachable -> "In casa, raggiungibile"
            link.relayOk -> "Fuori casa: le schede passano via internet, cifrate"
            link.lastError.isNotEmpty() -> link.lastError
            else -> "Non ancora controllato"
        }
        val status = ui.row(ui.dot(if (link.reachable || link.relayOk) ui.c.good else ui.c.wait, 11).apply { (layoutParams as LinearLayout.LayoutParams).marginEnd = dp(14) }).apply {
            setPadding(dp(16), dp(4), dp(12), dp(12))
            addView(ui.column(ui.label(pc.pcName, 16f, bold = true), ui.label(text, 13.5f, ui.c.muted).apply { setPadding(0, dp(5), dp(10), 0); setLineSpacing(0f, 1.2f) }), ui.lp(0, ui.WRAP, 1f))
            if (m.checking) addView(FrameLayout(m).apply {
                contentDescription = "Controllo in corso"
                addView(ProgressBar(m).apply { indeterminateTintList = ColorStateList.valueOf(ui.c.accentInk) }, FrameLayout.LayoutParams(dp(24), dp(24), Gravity.CENTER))
            }, ui.lp(dp(96), dp(48)))
            else addView(ui.button("Controlla") { m.checkPc() })
        }
        val rows = mutableListOf<View>(status)
        if (pc.relay.isEmpty()) rows += ui.note("Le schede passano solo sulla Wi-Fi di casa. Per mandarle anche da fuori, sul PC accendi Impostazioni → Telefono → Anche fuori casa.")
        if (state.outbox.isNotEmpty()) {
            rows += ui.group(if (state.outbox.size == 1) "In coda, parte da sola" else "In coda, partono da sole")
            for (t in state.outbox.toList()) rows += ui.item(ui.icon(R.drawable.ic_clock, 21, ui.c.muted), t.title.ifBlank { UrlRules.displayHost(t.url) }, "${UrlRules.displayHost(t.url)} · ${m.targetLabel(t.target)}",
                end = ui.iconButton(R.drawable.ic_close, "Togli dalla coda", size = 17) { state.outbox.remove(t); m.scheduleSave(); m.refreshScreen() })
        }
        // Beta 0.53: file offerti dal PC, le schede aperte là, e testo e file da mandare (solo sulla Wi-Fi di casa).
        if (Shared.offers.isNotEmpty()) {
            rows += ui.group("Dal PC")
            for (o in Shared.offers.toList()) rows += ui.item(ui.icon(R.drawable.ic_downloads, 21, ui.c.muted), o.name, DownloadInfo.size(o.size),
                end = ui.button("Scarica") { m.downloadOffer(o) })
        }
        rows += ui.group("Manda al PC")
        rows += ui.item(R.drawable.ic_notes, "Gli appunti", "Il testo copiato sul telefono arriva negli avvisi del PC") { m.sendClipboardToPc() }
        rows += ui.item(R.drawable.ic_image, "Foto e file", "Finiscono in Download\\VARCO dal telefono") { m.pickFilesForPc() }
        rows += ui.note("Testo, foto e file passano solo sulla Wi-Fi di casa. Da qualunque app: Condividi → «Manda al PC».")
        val onPc = m.link.pcTabs
        if (onPc.isNotEmpty()) {
            rows += ui.group("Sul PC adesso")
            onPc.forEach { rows += m.pcTabRow(it) }
        } else if (link.reachable) {
            rows += ui.group("Sul PC adesso")
            rows += ui.note("Nessuna pagina aperta sul PC (quelle in incognito non si vedono mai da qui).")
        }
        rows += ui.divider()
        rows += ui.item(R.drawable.ic_qr, "Collega di nuovo con un QR") { m.openScreen(Screen.PAIR) }
        rows += ui.item(R.drawable.ic_trash, "Scollega questo PC") {
            m.sheets.confirm("Scollegare ${pc.pcName}?", "Schede e preferiti restano su tutti e due. " + (if (state.outbox.isNotEmpty()) "Ciò che è in coda si perde. " else "") +
                "Per ricollegarli servirà di nuovo il QR.", "Scollega") {
                m.link.unpair(); m.scheduleSave(); m.backScreen(); m.say("Scollegato da ${pc.pcName}")
            }
        }
        return page("Il tuo PC", *rows.toTypedArray())
    }

    private fun pair(): View {
        val steps = listOf("Sul PC apri VARCO, poi Impostazioni → Telefono.", "Premi «Collega un telefono»: compare il QR.", "Telefono e PC devono essere sulla stessa Wi-Fi.")
        val list = ui.column().apply { setPadding(dp(12), dp(8), dp(12), dp(18)) }
        steps.forEachIndexed { i, s ->
            list.addView(ui.row(
                ui.label("${i + 1}", 15f, ui.c.muted, bold = true).apply { layoutParams = ui.lp(dp(28), ui.WRAP) },
                ui.label(s).apply { setLineSpacing(0f, 1.25f); layoutParams = ui.lp(0, ui.WRAP, 1f) }, gravity = Gravity.TOP,
            ).apply { setPadding(0, dp(9), 0, dp(9)) })
        }
        fun wide(v: View) = v.apply { layoutParams = ui.lp(ui.MATCH, ui.WRAP).apply { setMargins(dp(12), 0, dp(12), dp(8)) } }
        val queued = state.outbox.size
        return page("Collega il PC",
            ui.icon(R.drawable.ic_qr, 92, ui.c.accentInk).apply { (layoutParams as LinearLayout.LayoutParams).apply { gravity = Gravity.CENTER_HORIZONTAL; topMargin = dp(22); bottomMargin = dp(20) } },
            list,
            wide(ui.button("Inquadra il QR", primary = true) { m.scanPairingCode() }),
            wide(ui.button("Incolla il codice") {
                val text = m.clipText()
                if (text.isBlank()) m.say("Gli appunti sono vuoti: sul PC premi «Copia il codice» e mandalo al telefono", ms = 6000) else m.pairWith(text)
            }),
            if (queued > 0) ui.note(if (queued == 1) "La scheda in coda parte appena ti colleghi." else "Le $queued schede in coda partono appena ti colleghi.") else null)
    }

    // ------------------------------------------------------------------ impostazioni

    private fun settings(): View {
        val s = state.settings
        val newer = m.newerVersion()
        val saved = m.vault.live.size
        return page("Impostazioni",
            ui.group("Aspetto"),
            ui.segmented(listOf("scuro" to "Scuro", "chiaro" to "Chiaro", "oled" to "OLED"), ui.mode) { s.followPc = false; m.setLook(mode = it) },
            ui.item(R.drawable.ic_palette, "Tema", value = ui.theme.label) { m.openScreen(Screen.THEMES) },
            if (state.link != null) ui.toggle(R.drawable.ic_pc, "Uguale al PC", if (s.followPc) "Tema e modalità seguono il PC" else "Prende tema e modalità del PC", on = s.followPc) {
                s.followPc = it; m.scheduleSave()
                if (it) { if (state.link?.pcMode.isNullOrEmpty()) m.say("Li prendo al prossimo contatto col PC, sulla Wi-Fi di casa") else m.followPc() }
                m.refreshScreen()
            } else null,
            ui.group("Barra in basso"),
            ui.segmented(listOf("una" to "Schede e menu", "pannello" to "Pannello unico"), s.bar) { m.setLook(bar = it) },
            ui.note(if (s.bar == "pannello") "Un pulsante solo apre schede, comandi e ricerca, come F1 sul PC." else "Indirizzo, schede aperte e menu, ognuno col suo pulsante."),
            ui.toggle(R.drawable.ic_down, "Riduci la barra mentre leggo", on = s.shrinkBar) { s.shrinkBar = it; m.scheduleSave() },
            ui.group("Navigazione"),
            ui.item(R.drawable.ic_search, "Motore di ricerca", value = UrlRules.SEARCH_ENGINES[s.searchEngine]?.first) { m.sheets.engines() },
            ui.toggle(R.drawable.ic_shield, "Blocca annunci e tracker", "Le stesse liste del PC, solo per dominio", on = s.adblock) { on ->
                s.adblock = on
                m.ads.enabled = on
                m.scheduleSave()
                m.refreshScreen()
                if (on && !m.ads.ready) m.updateAds(quiet = true)
            },
            if (s.adblock) ui.item(R.drawable.ic_reload, if (m.ads.updating) "Aggiorno le liste…" else "Liste degli annunci", adListsText(),
                value = if (m.ads.updating) null else "Aggiorna") { m.updateAds(quiet = false) } else null,
            ui.item(R.drawable.ic_location, "Permessi dei siti", "Fotocamera, microfono e posizione",
                value = state.sitePerms.size.takeIf { it > 0 }?.toString()) { m.openScreen(Screen.PERMISSIONS) },
            ui.item(R.drawable.ic_history, "Cronologia", value = state.history.size.takeIf { it > 0 }?.toString()) { m.openScreen(Screen.HISTORY) },
            ui.group("Collegamento"),
            ui.item(R.drawable.ic_pc, state.link?.pcName ?: "Collega il PC", value = if (state.link == null) null else m.pcState()) { m.openScreen(if (state.link == null) Screen.PAIR else Screen.PC) },
            ui.group("Password"),
            ui.item(R.drawable.ic_key, if (saved > 0) "Password salvate in VARCO" else "Password", if (saved > 0) "Da passare a Bitwarden" else "Con Bitwarden", if (saved > 0) "$saved" else null) { m.openPasswords() },
            ui.group("VARCO"),
            if (newer != null) ui.item(R.drawable.ic_downloads, "Scarica VARCO $newer", "Adesso hai la ${m.version}", strong = true) { m.downloadUpdate() }
            else ui.item(R.drawable.ic_downloads, if (m.checkingUpdate) "Controllo…" else "Cerca aggiornamenti", value = m.version) { m.checkUpdate(manual = true) },
        )
    }

    private fun adListsText(): String {
        val a = m.ads
        if (!a.ready) return "Non ancora scaricate: arrivano alla prima Wi-Fi"
        val day = java.time.Instant.ofEpochMilli(a.updatedAt).atZone(java.time.ZoneId.systemDefault()).toLocalDate()
        val n = String.format(java.util.Locale.ITALIAN, "%,d", a.domains)
        return "$n domini · aggiornate il ${day.format(java.time.format.DateTimeFormatter.ofPattern("d MMMM", java.util.Locale.ITALIAN))}"
    }

    // ------------------------------------------------------------------ cronologia, download, permessi (Beta 0.52)

    private fun history(): View {
        val list = ui.column().apply { setPadding(dp(8), 0, dp(8), dp(24)) }
        val now = System.currentTimeMillis()
        val hm = java.time.format.DateTimeFormatter.ofPattern("HH:mm")
        fun fill() {
            list.removeAllViews()
            if (state.history.isEmpty()) {
                list.addView(ui.note("Le pagine che apri compaiono qui. Restano solo su questo telefono."))
                return
            }
            if (historyQuery.isBlank() && state.closed.isNotEmpty())
                list.addView(ui.item(R.drawable.ic_tab_reopen, "Schede chiuse di recente", value = "${state.closed.size}") { m.sheets.closedTabs() })
            val found = HistoryRules.search(state.history, historyQuery, 300)
            if (found.isEmpty()) list.addView(ui.note("Nessuna pagina con questo testo."))
            var day = ""
            for (v in found) {
                val label = HistoryRules.dayLabel(v.time, now)
                if (label != day) { day = label; list.addView(ui.group(label)) }
                val time = java.time.Instant.ofEpochMilli(v.time).atZone(java.time.ZoneId.systemDefault()).format(hm)
                list.addView(ui.item(m.sheets.siteLead(v.url, v.title), v.title.ifBlank { UrlRules.displayHost(v.url) }, "$time · ${UrlRules.displayHost(v.url)}",
                    end = ui.iconButton(R.drawable.ic_more, "Opzioni", ui.c.muted) { m.sheets.visitOptions(v) }) { m.navigate(v.url) }
                    .apply { setOnLongClickListener { m.sheets.visitOptions(v); true } })
            }
            if (found.size >= 300) list.addView(ui.note("Si vedono le 300 più recenti: scrivi qualcosa per trovare le altre."))
        }
        fill()
        val head = top("Cronologia", true, *listOfNotNull(if (state.history.isNotEmpty()) ui.iconButton(R.drawable.ic_trash, "Cancella la cronologia") { m.sheets.clearHistory() } else null).toTypedArray())
        val content = ui.column(head)
        val side = max(0, (screenWidth - dp(680)) / 2)
        content.setPadding(side, 0, side, 0)
        if (state.history.size > 5) {
            val input = ui.edit("Cerca nella cronologia", historyQuery)
            input.addTextChangedListener(object : TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
                override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
                override fun afterTextChanged(s: Editable?) { historyQuery = s?.toString().orEmpty(); fill() }
            })
            content.addView(ui.field(input), ui.lp(ui.MATCH, ui.WRAP).apply { setMargins(dp(14), 0, dp(14), dp(8)) })
            content.isFocusableInTouchMode = true
        }
        content.addView(ui.scroll(list), ui.lp(ui.MATCH, 0, 1f))
        return content
    }

    private fun downloads(): View {
        val items = DownloadInfo.query(m.downloadManager, state.downloads)
        // Quelli tolti da Android (o dal telefono) spariscono anche dall'elenco.
        if (items.size < state.downloads.size) { state.downloads.retainAll(items.map { it.id }.toSet()); m.scheduleSave() }
        if (items.isEmpty()) return page("Download", ui.note("I file che scarichi da VARCO compaiono qui. Li trovi anche nella cartella Download del telefono."))
        val rows = items.map { d ->
            val lead = if (d.running) FrameLayout(m).apply {
                addView(ProgressBar(m).apply { indeterminateTintList = ColorStateList.valueOf(ui.c.accentInk) }, FrameLayout.LayoutParams(dp(22), dp(22), Gravity.CENTER))
                layoutParams = ui.lp(dp(28), dp(28))
            } else ui.icon(if (d.failed) R.drawable.ic_warning else R.drawable.ic_downloads, 21, if (d.failed) ui.c.muted else ui.c.text)
            ui.item(lead, d.title, d.sub(), end = ui.iconButton(R.drawable.ic_more, "Opzioni per ${d.title}", ui.c.muted) { m.sheets.downloadOptions(d) }) {
                if (d.done) m.openDownload(d) else m.sheets.downloadOptions(d)
            }.apply { setOnLongClickListener { m.sheets.downloadOptions(d); true } }
        }
        // Finché qualcosa arriva, l'elenco si aggiorna da solo.
        if (items.any { it.running }) m.handler.postDelayed({ if (m.stack.lastOrNull() == Screen.DOWNLOADS) m.refreshScreen() }, 1000)
        return page("Download", *rows.toTypedArray())
    }

    private fun permissions(): View {
        if (state.sitePerms.isEmpty()) return page("Permessi dei siti", ui.note("Quando un sito chiede fotocamera, microfono o posizione, VARCO te lo chiede. Le risposte che fai ricordare compaiono qui."))
        val rows = mutableListOf<View>(ui.note("Togli una risposta e il sito tornerà a chiedere."))
        for ((origin, kinds) in state.sitePerms.toSortedMap(compareBy { SyncRules.hostOf(it) })) {
            rows += ui.group(SyncRules.hostOf(origin))
            for (k in PermRules.KINDS.filter { it in kinds }) {
                rows += ui.item(m.sheets.permIcon(k), PermRules.name(k), if (kinds[k] == true) "Consentito" else "Non consentito",
                    end = ui.iconButton(R.drawable.ic_close, "Togli la risposta per ${PermRules.label(k)}", ui.c.muted, 17) {
                        PermRules.forget(state.sitePerms, origin, k); m.scheduleSave(); m.refreshScreen()
                    })
            }
        }
        return page("Permessi dei siti", *rows.toTypedArray())
    }

    private fun themes(): View {
        val rows = mutableListOf<View>()
        val columns = (screenWidth / dp(110)).coerceIn(4, 7)
        for (preset in listOf(true, false)) {
            rows += ui.group(if (preset) "Con sfondo" else "Solo colore")
            Themes.ALL.filter { it.preset == preset }.chunked(columns).forEach { line ->
                val r = ui.row(gravity = Gravity.TOP)
                line.forEach { r.addView(swatch(it), ui.lp(0, ui.WRAP, 1f)) }
                repeat(columns - line.size) { r.addView(View(m), ui.lp(0, 1, 1f)) }
                rows += r
            }
        }
        return page("Tema", *rows.toTypedArray())
    }

    private fun swatch(th: VarcoTheme): View {
        val on = th.id == ui.theme.id
        val ring = FrameLayout(m).apply {
            if (on) background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setStroke(dp(2), ui.c.text) }
            addView(View(m).apply { background = ui.dotDrawable(th.accent).apply { setStroke(dp(1), 0x66808080) } }, FrameLayout.LayoutParams(dp(40), dp(40), Gravity.CENTER))
            layoutParams = ui.lp(dp(50), dp(50)).apply { gravity = Gravity.CENTER_HORIZONTAL }
        }
        return ui.column(ring, ui.line(th.label, 12f, if (on) ui.c.text else ui.c.muted, bold = on).apply {
            gravity = Gravity.CENTER; setPadding(dp(2), dp(5), dp(2), 0); layoutParams = ui.lp(ui.MATCH, ui.WRAP)
        }).apply {
            setPadding(0, dp(7), 0, dp(9))
            background = ui.pressable(0, 14f)
            isSelected = on
            contentDescription = "Tema ${th.label}"
            setOnClickListener { if (!on) { m.state.settings.followPc = false; m.setLook(theme = th) } }
        }
    }

    // ------------------------------------------------------------------ preferiti e password

    private fun bookmarks(): View {
        val items = state.liveBookmarks
        if (items.isEmpty()) return page("Preferiti", ui.note("Ancora nessun preferito. Dal menu di una pagina tocca la stella." +
            if (state.link != null) " Quelli del PC arrivano da soli quando sei sulla Wi-Fi di casa." else " Quelli del PC arrivano dopo il collegamento."))
        return page("Preferiti", *items.map { b ->
            ui.item(m.sheets.siteLead(b.url, b.label()), b.label(), UrlRules.displayHost(b.url),
                end = ui.iconButton(R.drawable.ic_more, "Opzioni per ${b.label()}", ui.c.muted) { m.sheets.bookmarkOptions(b) }) { m.navigate(b.url) }
                .apply { setOnLongClickListener { m.sheets.bookmarkOptions(b); true } }
        }.toTypedArray())
    }

    /**
     * Beta 0.54: come sul PC, le password passano a Bitwarden. Quelle già salvate restano in sola lettura (si compilano
     * e si copiano) finché non le esporti e cancelli; VARCO non ne salva di nuove.
     */
    private fun passwords(): View {
        val items = m.vault.live.sortedWith(compareBy({ SyncRules.hostOf(it.origin) }, { it.username }))
        val s = state.settings
        val rows = mutableListOf<View>()
        val app = m.hasBitwarden()
        rows += ui.group("Bitwarden")
        rows += ui.item(R.drawable.ic_key, if (app) "Apri Bitwarden" else "Installa Bitwarden",
            if (app) "Nelle sue impostazioni accendi la compilazione automatica: funziona anche in VARCO" else "Gratis, dal Play Store. Le password nuove le salva lui") { m.openBitwarden() }
        rows += ui.item(R.drawable.ic_external, "Vault web", "Si apre in un altro browser, non in VARCO") { m.openOutside(WEB_VAULT) }
        if (items.isNotEmpty()) {
            rows += ui.group("Da passare a Bitwarden")
            rows += ui.note(if (s.pwExportedAt == 0L) "VARCO non salva più password nuove. Queste ${items.size} restano solo qui, in sola lettura: esportale, importale in Bitwarden, poi cancellale da VARCO."
                else "Esportate il ${day(s.pwExportedAt)}. Nel Vault web: Strumenti → Importa dati → «Bitwarden (csv)». Controlla che ci siano, elimina il file, poi cancellale da qui.")
            rows += ui.item(R.drawable.ic_share, if (s.pwExportedAt == 0L) "Esporta per Bitwarden…" else "Esporta di nuovo…", "Un file CSV con le password in chiaro: scegli tu dove", strong = s.pwExportedAt == 0L) { m.exportPasswords() }
            if (s.pwExportedAt > 0L) rows += ui.item(R.drawable.ic_trash, "Cancella da VARCO…", "Tutte, dopo averle importate") { m.deleteAllPasswords() }
            rows += ui.group(if (items.size == 1) "Una password" else "${items.size} password")
        } else rows += ui.note("In VARCO non ci sono password: le salva e le compila Bitwarden.")
        for (e in items) rows += ui.item(m.sheets.siteLead(e.origin, SyncRules.hostOf(e.origin)), SyncRules.hostOf(e.origin), e.user()) { m.sheets.password(e) }
        if (m.vault.never.isNotEmpty()) {
            rows += ui.divider()
            rows += ui.item(R.drawable.ic_close, "Siti per cui non chiedo", value = "${m.vault.never.size}") { m.sheets.neverSites() }
        }
        return page("Password", *rows.toTypedArray())
    }

    private fun day(at: Long): String = java.text.SimpleDateFormat("d MMMM yyyy", java.util.Locale.ITALIAN).format(java.util.Date(at))

    private companion object {
        const val CARD = 200
        const val WEB_VAULT = "https://vault.bitwarden.com/"
    }
}
