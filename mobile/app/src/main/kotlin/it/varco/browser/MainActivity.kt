package it.varco.browser

import android.Manifest
import android.app.Activity
import android.app.DownloadManager
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.Context
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.app.SearchManager
import android.content.ClipDescription
import android.content.ClipboardManager
import android.content.Intent
import android.content.res.ColorStateList
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.Message
import android.os.SystemClock
import android.text.TextUtils
import android.util.TypedValue
import android.view.GestureDetector
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.accessibility.AccessibilityManager
import android.view.inputmethod.InputMethodManager
import android.view.textclassifier.TextClassifier
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import android.window.OnBackInvokedDispatcher
import org.json.JSONObject
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.abs

/** Le pagine intere, sopra la scheda (Screens.kt). */
enum class Screen { TABS, PC, PAIR, SETTINGS, THEMES, BOOKMARKS, PASSWORDS, HISTORY, DOWNLOADS, PERMISSIONS }

/**
 * Beta 0.30: VARCO per Android. Beta 0.51: interfaccia rifatta (design/BRIEF-android.md).
 *
 * Dal basso in alto: lo sfondo del tema, la scheda aperta (Home o pagina) con la barra, le pagine intere (Screens.kt),
 * i pannelli che salgono dal basso (Sheets.kt), gli avvisi. Tutto è costruito nel codice: build() lo rifà quando cambi tema.
 */
class MainActivity : Activity(), Pages.Listener, Link.Listener {
    internal lateinit var state: BrowserState
    internal lateinit var pages: Pages
    internal lateinit var link: Link
    internal lateinit var vault: Vault
    internal val ads by lazy { AdBlock(this) }
    internal val ui = Ui(this)
    internal val sheets = Sheets(this)
    internal val screens = Screens(this)
    internal val handler = Handler(Looper.getMainLooper())
    private val italian = Locale.ITALIAN
    private fun dp(v: Int) = ui.dp(v)

    private lateinit var root: FrameLayout
    /** Tutto tranne lo sfondo e i video a schermo intero: in orizzontale si scosta dal foro della fotocamera. */
    private lateinit var stage: FrameLayout
    /** La scheda aperta e la barra: ciò che sta sotto pagine intere e pannelli. */
    private lateinit var main: FrameLayout
    private lateinit var wallpaper: ImageView
    private lateinit var home: ScrollView
    private lateinit var homeContent: LinearLayout
    private var clock: TextView? = null
    private var date: TextView? = null
    private lateinit var pageHost: FrameLayout
    private lateinit var bar: LinearLayout
    private lateinit var mini: LinearLayout
    private lateinit var miniText: TextView
    private lateinit var miniIcon: ImageView
    private lateinit var progress: View
    private lateinit var address: TextView
    private lateinit var addressIcon: ImageView
    private lateinit var reload: View
    private var tabCount: TextView? = null
    private lateinit var screenLayer: FrameLayout
    private lateinit var sheetLayer: FrameLayout
    private lateinit var fullscreen: FrameLayout

    private var sysTop = 0
    private var sysBottom = 0
    private var imeBottom = 0
    private var sheet: View? = null
    /** Le pagine intere aperte: si vede l'ultima. */
    internal val stack = mutableListOf<Screen>()
    private var fullscreenCallback: WebChromeClient.CustomViewCallback? = null
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var lastWallpaper: String? = null
    private var resumed = false
    private var staleWhilePaused = false

    internal val version: String by lazy { packageManager.getPackageInfo(packageName, 0).versionName ?: "" }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.setDecorFitsSystemWindows(false)
        // Beta 0.55: ciò che i siti hanno lasciato in incognito l'ultima volta (anche se VARCO è stato chiuso a forza) si cancella.
        Incognito.wipe()
        // Beta 0.53: stato, password e collegamento li condivide anche «Manda al PC» dal Condividi.
        Shared.init(this, this)
        state = Shared.state
        vault = Shared.vault
        link = Shared.link
        link.listener = this
        if (state.tabs.none { state.isIncognito(it.workspace) }) state.closeIncognito()
        state.relockAll()
        followedLook()?.let { (th, mode) -> state.settings.theme = th.id; state.settings.mode = mode }
        ui.use(Themes.byId(state.settings.theme), state.settings.mode)
        pages = Pages(this, state, this)
        ads.enabled = state.settings.adblock
        ads.offSites = state.adOff.toSet()
        pages.ads = ads
        ads.load()
        registerReceiver(downloadDone, IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE), Context.RECEIVER_EXPORTED)
        pages.canCapture = { stack.isEmpty() && sheet == null && fullscreen.visibility != View.VISIBLE && pages.errors[state.current()?.id] == null }
        build()
        if (Build.VERSION.SDK_INT >= 33) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT) { handleBack() }
        }
        handleIntent(intent)
        show()
        tickClock()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (handleIntent(intent)) { closeSheet(); closeScreens() }
        show()
    }

    @Deprecated("Solo Android 11 e 12: dal 13 si usa OnBackInvokedDispatcher")
    override fun onBackPressed() { handleBack() }

    override fun onPause() {
        super.onPause()
        resumed = false
        state.current()?.let { pages.snapshot(it.id) }
        pages.pauseAll()
        link.stopPolling()
        hidePwChip()
        save()
    }

    override fun onResume() {
        super.onResume()
        resumed = true
        pages.resumeAll()
        if (staleWhilePaused) { staleWhilePaused = false; show() }
        state.workspace(lockedAway)?.let { ws -> lockedAway = ""; say("«${ws.name}» si è richiuso", R.drawable.ic_lock, action = "Apri" to { goWorkspace(ws.id) }) }
        link.listener = this
        takeParked()
        link.startPolling()
        if (System.currentTimeMillis() - state.settings.updateChecked >= UpdateRules.EVERY_MS) checkUpdate(manual = false)
        // Le liste degli annunci: appena caricate quelle salvate si vede se sono da rinnovare.
        handler.postDelayed({ if (resumed && ads.shouldUpdate()) ads.update { if (stack.lastOrNull() == Screen.SETTINGS) refreshScreen() } }, 3000)
    }

    /** Beta 0.55: VARCO in secondo piano: i workspace con password si richiudono. Se eri dentro uno, al ritorno sei nel primo libero. */
    override fun onStop() {
        super.onStop()
        if (state.unlocked.isEmpty()) return
        val from = state.workspace()
        if (state.relockAll()) {
            staleWhilePaused = true
            closeSheet(); closeScreens()
            from?.let { lockedAway = it.id }
        }
    }
    private var lockedAway = ""

    override fun onDestroy() {
        try { unregisterReceiver(downloadDone) } catch (_: Exception) { }
        handler.removeCallbacksAndMessages(null)
        link.stopPolling()
        if (link.listener === this) link.listener = Shared.Parked
        pages.destroyAll()
        super.onDestroy()
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        refreshScreen()
        root.requestApplyInsets()
    }

    // ------------------------------------------------------------------ interfaccia

    private fun build() {
        val c = ui.c
        clock = null; date = null; tabCount = null
        pwChip = null; snack = null; sheet = null; reading = false
        root = FrameLayout(this).apply { setBackgroundColor(c.ground) }
        wallpaper = ImageView(this).apply { scaleType = ImageView.ScaleType.CENTER_CROP }
        lastWallpaper = null
        root.addView(wallpaper, FrameLayout.LayoutParams(ui.MATCH, ui.MATCH))
        // Velo sopra lo sfondo, pieno in basso dove c'è la barra (come la Home del PC). In chiaro è più fitto: il testo è scuro.
        root.addView(View(this).apply {
            background = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                if (c.light) intArrayOf(Themes.alpha(c.ground, .72f), Themes.alpha(c.ground, .85f), c.ground)
                else intArrayOf(Themes.alpha(c.ground, .25f), Themes.alpha(c.ground, .6f), c.ground))
        }, FrameLayout.LayoutParams(ui.MATCH, ui.MATCH))
        stage = FrameLayout(this)
        root.addView(stage, FrameLayout.LayoutParams(ui.MATCH, ui.MATCH))
        main = FrameLayout(this)
        stage.addView(main, FrameLayout.LayoutParams(ui.MATCH, ui.MATCH))

        homeContent = ui.column().apply { clipToPadding = false }
        home = ui.scroll(homeContent)
        main.addView(home, FrameLayout.LayoutParams(ui.MATCH, ui.MATCH))
        pageHost = FrameLayout(this).apply { setBackgroundColor(c.ground) }
        main.addView(pageHost, FrameLayout.LayoutParams(ui.MATCH, ui.MATCH))
        buildBar()
        buildFindBar()

        screenLayer = FrameLayout(this).apply { visibility = View.GONE; isClickable = true; setBackgroundColor(c.ground) }
        stage.addView(screenLayer, FrameLayout.LayoutParams(ui.MATCH, ui.MATCH))
        sheetLayer = FrameLayout(this).apply {
            visibility = View.GONE
            setBackgroundColor(0x80000000.toInt())
            setOnClickListener { closeSheet() }
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }
        stage.addView(sheetLayer, FrameLayout.LayoutParams(ui.MATCH, ui.MATCH))
        fullscreen = FrameLayout(this).apply { setBackgroundColor(0xFF000000.toInt()); visibility = View.GONE }
        root.addView(fullscreen, FrameLayout.LayoutParams(ui.MATCH, ui.MATCH))

        // Gli spazi di sistema li gestisce VARCO e alle pagine web non arrivano: sono già fuori dalle barre e dalla tastiera.
        root.setOnApplyWindowInsetsListener { _, insets ->
            val sys = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
            sysTop = sys.top; sysBottom = sys.bottom
            imeBottom = insets.getInsets(WindowInsets.Type.ime()).bottom
            (stage.layoutParams as FrameLayout.LayoutParams).apply { leftMargin = sys.left; rightMargin = sys.right; stage.layoutParams = this }
            applyInsets()
            WindowInsets.CONSUMED
        }
        setContentView(root)
        window.statusBarColor = 0
        window.navigationBarColor = 0
        window.isNavigationBarContrastEnforced = false
        val lightBars = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
        window.insetsController?.setSystemBarsAppearance(if (c.light) lightBars else 0, lightBars)
    }

    /** La barra in basso: indirizzo, ricarica, schede, menu. Con il pannello unico: indirizzo, ricarica e un pulsante che apre tutto. */
    private fun buildBar() {
        val c = ui.c
        progress = View(this).apply { setBackgroundColor(c.accentInk); pivotX = 0f; scaleX = 0f; alpha = 0f }
        addressIcon = ui.icon(R.drawable.ic_search, 17, c.muted)
        address = ui.line("")
        val pill = ui.row(addressIcon.apply { (layoutParams as LinearLayout.LayoutParams).marginEnd = dp(10) }).apply {
            addView(address, ui.lp(0, ui.WRAP, 1f))
            background = ui.pressable(0, 17f)
            setPadding(dp(12), 0, dp(8), 0)
        }
        swipeTabs(pill)
        reload = ui.iconButton(R.drawable.ic_reload, "Ricarica") { reloadCurrent() }
        val controls = ui.row().apply {
            setPadding(dp(5), dp(5), dp(5), dp(5))
            addView(pill, ui.lp(0, dp(48), 1f))
            addView(reload)
        }
        // Beta 0.31: tenendo premuto l'ultimo pulsante mandi la pagina al PC con la destinazione dell'ultima volta.
        if (state.settings.bar == "pannello") {
            controls.addView(ui.iconButton(R.drawable.ic_up, "Apri schede e comandi", size = 23) { sheets.panel() }.apply { setOnLongClickListener { quickSendToPc(); true } })
        } else {
            val count = ui.label("1", bold = true).apply {
                setTextSize(TypedValue.COMPLEX_UNIT_DIP, 11.5f)
                gravity = Gravity.CENTER
                background = ui.round(0, 7f, c.text, 1.7f)
            }
            tabCount = count
            controls.addView(FrameLayout(this).apply {
                background = ui.pressable(0, 24f)
                addView(count, FrameLayout.LayoutParams(dp(23), dp(23), Gravity.CENTER))
                setOnClickListener { openTabs() }
                setOnLongClickListener { newTab(); true }
            }, ui.lp(dp(48), dp(48)))
            controls.addView(ui.iconButton(R.drawable.ic_menu, "Menu") { sheets.menu() }.apply { setOnLongClickListener { quickSendToPc(); true } })
        }
        bar = ui.column(controls).apply {
            background = ui.round(c.tile, 22f, c.edge2)
            ui.clip(this, 22f)
            isClickable = true
            addView(progress, ui.lp(ui.MATCH, dp(2)))
        }
        main.addView(bar, FrameLayout.LayoutParams(ui.MATCH, dp(BAR), Gravity.BOTTOM))

        miniIcon = ui.icon(R.drawable.ic_lock, 13, c.muted)
        miniText = ui.line("", 13f)
        mini = ui.row(ui.row(miniIcon.apply { (layoutParams as LinearLayout.LayoutParams).marginEnd = dp(7) }, miniText).apply {
            background = ui.round(c.tile, 16f, c.edge2)
            setPadding(dp(14), 0, dp(14), 0)
            minimumHeight = dp(32)
        }).apply {
            contentDescription = "Mostra la barra"
            setPadding(dp(6), 0, dp(6), 0)
            minimumHeight = dp(48)
            visibility = View.GONE
            setOnClickListener { setReading(false) }
        }
        main.addView(mini, FrameLayout.LayoutParams(ui.WRAP, ui.WRAP, Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL))
    }

    private fun applyInsets() {
        (bar.layoutParams as FrameLayout.LayoutParams).apply { leftMargin = dp(8); rightMargin = dp(8); bottomMargin = sysBottom + dp(6); bar.layoutParams = this }
        (findBar.layoutParams as FrameLayout.LayoutParams).apply { leftMargin = dp(8); rightMargin = dp(8); bottomMargin = maxOf(sysBottom, imeBottom) + dp(6); findBar.layoutParams = this }
        (mini.layoutParams as FrameLayout.LayoutParams).apply { bottomMargin = sysBottom; mini.layoutParams = this }
        home.setPadding(0, sysTop + dp(6), 0, sysBottom + dp(BAR + 14))
        // Con la tastiera aperta la pagina si accorcia: il campo in cui scrivi resta in vista.
        pageHost.setPadding(0, sysTop, 0, maxOf(sysBottom + if (reading) 0 else dp(BAR + 12), if (sheet == null && stack.isEmpty()) imeBottom + if (finding) dp(BAR + 12) else 0 else 0))
        screenLayer.setPadding(0, sysTop, 0, maxOf(sysBottom, if (sheet == null) imeBottom else 0))
        sheet?.let { s ->
            (s.layoutParams as FrameLayout.LayoutParams).apply { topMargin = sysTop + dp(40); bottomMargin = imeBottom; s.layoutParams = this }
            s.setPadding(dp(10), dp(8), dp(10), dp(10) + if (imeBottom > 0) 0 else sysBottom)
        }
        placeFloating()
    }

    /** L'avviso e il suggerimento delle password stanno appena sopra ciò che c'è in basso. */
    private fun placeFloating() {
        val over = when {
            finding -> maxOf(sysBottom, imeBottom) + dp(BAR + 14)
            imeBottom > 0 -> imeBottom + dp(8)
            sheet != null -> sysBottom + dp(10)
            stack.lastOrNull() == Screen.TABS -> sysBottom + dp(78)
            stack.isNotEmpty() -> sysBottom + dp(12)
            reading -> sysBottom + dp(52)
            else -> sysBottom + dp(BAR + 14)
        }
        // Un avviso nato prima del pannello ne coprirebbe i pulsanti: torna quando il pannello si chiude.
        snack?.visibility = if (sheet == null || snackSheet === sheet) View.VISIBLE else View.INVISIBLE
        for (v in listOfNotNull(snack, pwChip)) {
            (v.layoutParams as FrameLayout.LayoutParams).bottomMargin = over + if (v === pwChip && snack != null) dp(64) else 0
            v.requestLayout()
        }
    }

    /** Scorrendo l'indirizzo a destra o a sinistra passi alla scheda vicina, come in Chrome. */
    private fun swipeTabs(pill: View) {
        val detector = GestureDetector(this, object : GestureDetector.SimpleOnGestureListener() {
            override fun onDown(e: MotionEvent) = true
            override fun onSingleTapUp(e: MotionEvent) = pill.performClick()
            override fun onFling(e1: MotionEvent?, e2: MotionEvent, vx: Float, vy: Float): Boolean {
                if (abs(vx) < abs(vy) * 1.5f || abs(vx) < 600) return false
                val list = state.tabsOf()
                val i = list.indexOf(state.current())
                val next = list.getOrNull(if (vx < 0) i + 1 else i - 1) ?: return true
                select(next, if (vx < 0) 1 else -1)
                return true
            }
        })
        pill.setOnClickListener { editAddress() }
        pill.setOnTouchListener { v, e ->
            if (e.action == MotionEvent.ACTION_DOWN) v.isPressed = true
            if (e.action == MotionEvent.ACTION_UP || e.action == MotionEvent.ACTION_CANCEL) v.isPressed = false
            detector.onTouchEvent(e)
            true
        }
    }

    /** Tocchi l'indirizzo: il campo per scrivere, con l'indirizzo di adesso già selezionato. */
    private fun editAddress() {
        val t = state.current() ?: return
        val text = if (t.url == UrlRules.HOME) "" else UrlRules.searchedText(t.url, state.settings.searchEngine) ?: t.url
        if (state.settings.bar == "pannello") sheets.panel(text, focus = true) else sheets.edit(text)
    }

    /** Mostra la scheda aperta: la Home oppure la sua pagina. */
    internal fun show() {
        val tab = state.current() ?: return
        // Beta 0.55: l'anteprima nelle app recenti non mostra l'incognito né un workspace con password.
        if (Build.VERSION.SDK_INT >= 33) setRecentsScreenshotEnabled(!state.isPrivate(tab.workspace))
        val isHome = tab.url == UrlRules.HOME
        updateWallpaper()
        if (pwChip != null && SyncRules.originOf(tab.url) != pwChipOrigin) hidePwChip()
        if (finding && (findTab != tab.id || isHome || pages.errors[tab.id] != null)) stopFind()
        stopReading()
        if (isHome) {
            pageHost.removeAllViews()
            pageHost.visibility = View.GONE
            home.visibility = View.VISIBLE
            buildHome()
        } else {
            val error = pages.errors[tab.id]
            if (error != null) {
                pageHost.removeAllViews()
                pageHost.addView(errorView(tab, error), FrameLayout.LayoutParams(ui.MATCH, ui.MATCH))
            } else {
                val view = pages.wake(tab)
                if (view.parent !== pageHost || pageHost.childCount != 1) {
                    pageHost.removeAllViews()
                    (view.parent as? ViewGroup)?.removeView(view)
                    pageHost.addView(view, FrameLayout.LayoutParams(ui.MATCH, ui.MATCH))
                }
            }
            pageHost.visibility = View.VISIBLE
            home.visibility = View.GONE
        }
        pages.trim(tab.id)
        updateBar()
        scheduleSave()
    }

    private fun updateBar() {
        val tab = state.current() ?: return
        val isHome = tab.url == UrlRules.HOME
        val searched = UrlRules.searchedText(tab.url, state.settings.searchEngine)
        address.text = when {
            isHome -> "Cerca o scrivi un indirizzo"
            searched != null -> searched
            else -> UrlRules.displayHost(tab.url)
        }
        address.setTextColor(if (isHome) ui.c.muted else ui.c.text)
        val icon = when {
            isHome || searched != null -> R.drawable.ic_search
            pages.errors[tab.id] != null -> R.drawable.ic_warning
            tab.url.startsWith("https://") -> R.drawable.ic_lock
            else -> R.drawable.ic_info
        }
        addressIcon.setImageResource(icon)
        miniIcon.setImageResource(icon)
        miniText.text = address.text.take(40)
        reload.visibility = if (isHome) View.GONE else View.VISIBLE
        val n = state.tabsOf().size
        tabCount?.let {
            it.text = if (n > 99) "99" else n.toString()
            (it.parent as View).contentDescription = if (n == 1) "Una scheda aperta" else "$n schede aperte"
        }
        onProgress(tab, pages.progress[tab.id] ?: 100)
    }

    private fun updateWallpaper() {
        val dir = Themes.assetDir(ui.theme)
        if (lastWallpaper == dir) return
        lastWallpaper = dir
        wallpaper.setImageBitmap(asset("$dir/wallpaper.jpg", maxOf(resources.displayMetrics.heightPixels, resources.displayMetrics.widthPixels)))
    }

    // ------------------------------------------------------------------ Home

    /** Workspace in alto, ora grande, i preferiti come icone, e in fondo ciò che riguarda il PC. La ricerca è la barra in basso. */
    private fun buildHome() {
        val c = ui.c
        homeContent.removeAllViews()
        homeContent.setPadding(dp(20), 0, dp(20), 0)
        val ws = state.workspace() ?: return
        val badge = when {
            ws.incognito -> ui.icon(R.drawable.ic_incognito, 20)
            ws.locked -> ui.icon(R.drawable.ic_lock, 18)
            else -> ui.dot(ws.color)
        }
        homeContent.addView(ui.row(badge.apply { (layoutParams as LinearLayout.LayoutParams).marginEnd = dp(10) }, ui.line(ws.name)).apply {
            background = ui.pressable(0, 14f)
            setPadding(dp(10), 0, dp(14), 0)
            minimumHeight = dp(48)
            contentDescription = "Workspace ${ws.name}: apri schede e workspace"
            setOnClickListener { openTabs() }
        }, ui.lp(ui.WRAP, ui.WRAP).apply { marginStart = -dp(10) })
        homeContent.addView(View(this), ui.lp(1, 0, 1f))
        clock = ui.label().apply {
            setTextSize(TypedValue.COMPLEX_UNIT_DIP, 70f)
            typeface = Typeface.create("sans-serif-light", Typeface.NORMAL)
            fontFeatureSettings = "tnum"
            letterSpacing = -.02f
            setPadding(0, dp(20), 0, 0)
        }.also { homeContent.addView(it) }
        date = ui.label().apply { setPadding(dp(2), dp(6), 0, 0) }.also { homeContent.addView(it) }
        writeClock()
        // Beta 0.55: cosa fa e non fa l'incognito, detto chiaro.
        if (ws.incognito) homeContent.addView(ui.label("Sei in incognito. VARCO non ricorda pagine, ricerche e schede; cookie e dati dei siti si cancellano quando chiudi l’ultima scheda in incognito. " +
            (if (Incognito.separate) "I siti non vedono i cookie delle tue schede normali." else "Su questo telefono i cookie sono in comune con le schede normali: aggiorna Android System WebView dal Play Store per separarli.") +
            " I download restano, e chi gestisce la rete può vedere i siti che apri.", 14f, c.muted).apply {
            setLineSpacing(0f, 1.25f); setPadding(dp(2), dp(20), 0, dp(4))
        })

        val marks = state.liveBookmarks.take(8)
        if (marks.isEmpty()) {
            homeContent.addView(ui.label(if (state.link == null) "Qui compaiono i tuoi preferiti. Collegando il PC arrivano da soli."
                else "Qui compaiono i tuoi preferiti: li aggiungi con la stella nel menu.", 14f, c.muted).apply {
                setLineSpacing(0f, 1.25f); setPadding(dp(2), dp(24), 0, dp(8))
            })
        } else {
            val grid = ui.column().apply { setPadding(0, dp(22), 0, 0) }
            marks.chunked(4).forEach { four ->
                val r = ui.row(gravity = Gravity.TOP)
                four.forEach { r.addView(homeTile(it), ui.lp(0, ui.WRAP, 1f)) }
                repeat(4 - four.size) { r.addView(View(this), ui.lp(0, 1, 1f)) }
                grid.addView(r)
            }
            homeContent.addView(grid, ui.lp(ui.MATCH, ui.WRAP).apply { marginStart = -dp(8); marginEnd = -dp(8) })
        }
        val queued = state.outbox.size
        val line = when {
            state.link == null -> ui.item(R.drawable.ic_pc, "Collega VARCO sul PC", "Mandi schede da una parte all’altra") { openScreen(Screen.PAIR) }
            queued == 1 -> ui.item(R.drawable.ic_clock, "Una scheda aspetta il PC", "Parte da sola appena il PC risponde") { openScreen(Screen.PC) }
            queued > 1 -> ui.item(R.drawable.ic_clock, "$queued schede aspettano il PC", "Partono da sole appena il PC risponde") { openScreen(Screen.PC) }
            else -> null
        }
        if (line != null) {
            homeContent.addView(View(this).apply { setBackgroundColor(c.edge2) }, ui.lp(ui.MATCH, dp(1)).apply { topMargin = dp(14); bottomMargin = dp(4) })
            homeContent.addView(line, ui.lp(ui.MATCH, ui.WRAP).apply { marginStart = -dp(12); marginEnd = -dp(12) })
        }
        // Beta 0.53: le schede aperte adesso sul PC (solo in casa), le prime tre; le altre nella pagina del PC.
        val onPc = if (state.link == null) emptyList() else link.pcTabs
        if (onPc.isNotEmpty()) {
            homeContent.addView(ui.group("Sul PC adesso"), ui.lp(ui.MATCH, ui.WRAP).apply { marginStart = -dp(12); marginEnd = -dp(12); topMargin = dp(10) })
            onPc.take(3).forEach { homeContent.addView(pcTabRow(it), ui.lp(ui.MATCH, ui.WRAP).apply { marginStart = -dp(12); marginEnd = -dp(12) }) }
            if (onPc.size > 3) homeContent.addView(ui.item(R.drawable.ic_pc, "Tutte le ${onPc.size} schede del PC") { openScreen(Screen.PC) },
                ui.lp(ui.MATCH, ui.WRAP).apply { marginStart = -dp(12); marginEnd = -dp(12) })
        }
    }

    /** Beta 0.53: una scheda aperta sul PC; toccandola si apre qui sul telefono. */
    internal fun pcTabRow(t: Link.PcTab): View {
        val host = UrlRules.displayHost(t.url)
        return ui.item(ui.favicon(pages.siteIcons.of(t.url), host.ifEmpty { t.title }), t.title.ifBlank { host }, listOf(host, t.workspace).filter { it.isNotBlank() }.joinToString(" · ")) {
            newTab(t.url); say("Aperta dal PC: ${t.title.ifBlank { host }}", R.drawable.ic_pc)
        }
    }

    private fun homeTile(b: Bookmark): View {
        val icon = ui.favicon(pages.siteIcons.of(b.url), UrlRules.displayHost(b.url).ifEmpty { b.label() }, 48).apply {
            background = ui.round(if (ui.c.light) ui.c.tile else ui.c.rowHover, 14f)
            (layoutParams as LinearLayout.LayoutParams).gravity = Gravity.CENTER_HORIZONTAL
        }
        return ui.column(icon, ui.line(b.label(), 12.5f).apply { gravity = Gravity.CENTER; setPadding(0, dp(8), 0, 0); layoutParams = ui.lp(ui.MATCH, ui.WRAP) }).apply {
            background = ui.pressable(0, 14f)
            setPadding(dp(4), dp(10), dp(4), dp(10))
            contentDescription = b.label()
            setOnClickListener { navigate(b.url) }
            setOnLongClickListener { sheets.bookmarkOptions(b); true }
        }
    }

    private fun writeClock() {
        val now = LocalDateTime.now()
        clock?.text = now.format(DateTimeFormatter.ofPattern("HH:mm", italian))
        date?.text = now.format(DateTimeFormatter.ofPattern("EEEE d MMMM", italian)).replaceFirstChar { it.titlecase(italian) }
    }

    private fun tickClock() {
        writeClock()
        handler.postDelayed(::tickClock, (60 - LocalDateTime.now().second) * 1000L + 50)
    }

    /** Un'immagine dagli asset, rimpicciolita per non sprecare memoria. */
    private fun asset(path: String, maxSide: Int): Bitmap? = try {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        assets.open(path).use { BitmapFactory.decodeStream(it, null, bounds) }
        var sample = 1
        while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= maxSide) sample *= 2
        assets.open(path).use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = sample }) }
    } catch (_: Exception) { null }

    private var wallThumb: Pair<String, Bitmap?>? = null
    /** Lo sfondo in piccolo, per le Home nella griglia delle schede. */
    internal fun wallpaperThumb(): Bitmap? {
        val dir = Themes.assetDir(ui.theme)
        wallThumb?.let { if (it.first == dir) return it.second }
        return asset("$dir/wallpaper.jpg", 400).also { wallThumb = dir to it }
    }

    // ------------------------------------------------------------------ pagina che non si apre

    private fun errorView(tab: Tab, error: Pages.PageError): View {
        val host = UrlRules.displayHost(error.url)
        val (title, text) = when (error.problem) {
            Pages.Problem.OFFLINE -> "Sei senza rete" to "Controlla la Wi-Fi o i dati del telefono, poi riprova."
            Pages.Problem.HOST -> "Non trovo $host" to "L’indirizzo potrebbe essere scritto male, oppure la rete non arriva fin lì."
            Pages.Problem.TIMEOUT -> "Non riesco ad aprire $host" to "Il sito non risponde. Può essere spento, oppure la rete del telefono non arriva fin lì."
            Pages.Problem.CERTIFICATE -> "$host non è sicuro" to "Il certificato del sito non è valido: qualcuno potrebbe leggere ciò che scrivi. VARCO non lo apre."
            Pages.Problem.CRASH -> "Questa pagina si è bloccata" to "Le altre schede non sono state toccate."
            Pages.Problem.OTHER -> "Non riesco ad aprire $host" to "La pagina non si è caricata."
        }
        val buttons = ui.row(ui.button("Riprova", primary = true) { reloadCurrent() }).apply { setPadding(0, dp(22), 0, 0) }
        val pc = state.link
        if (pc != null && error.problem != Pages.Problem.CRASH && error.problem != Pages.Problem.CERTIFICATE)
            buttons.addView(ui.button("Aprilo sul PC") { sendToPc(tab, pc.lastTarget) }, ui.lp(ui.WRAP, ui.WRAP).apply { marginStart = dp(8) })
        val content = ui.column(
            ui.icon(R.drawable.ic_warning, 34, ui.c.muted),
            ui.label(title, 21f, bold = true).apply { setPadding(0, dp(16), 0, dp(10)); setLineSpacing(0f, 1.15f) },
            ui.label(text, 15f, ui.c.muted).apply { setLineSpacing(0f, 1.3f) }, buttons,
        ).apply { gravity = Gravity.CENTER_VERTICAL; setPadding(dp(28), dp(20), dp(28), dp(20)) }
        return ui.scroll(content).apply { setBackgroundColor(ui.c.ground) }
    }

    internal fun reloadCurrent() {
        val tab = state.current() ?: return
        pages.reload(tab)
        show()
    }

    // ------------------------------------------------------------------ la barra si ritira mentre leggi

    private var reading = false
    private var readingLock = 0L
    private var scrollAnchor = 0

    override fun onPageScroll(tab: Tab, y: Int, before: Int) {
        if (tab.id != state.current()?.id || !state.settings.shrinkBar || imeBottom > 0 || finding) return
        // Appena cambia l'altezza della pagina arrivano scorrimenti che non hai fatto tu.
        if (SystemClock.uptimeMillis() < readingLock) { scrollAnchor = y; return }
        // L'àncora è dove hai cambiato direzione: conta quanto ti sei spostato da lì.
        if (if (y > before) before < scrollAnchor else before > scrollAnchor) scrollAnchor = before
        if (!reading && y - scrollAnchor > dp(28) && y > dp(80) && worthReading(tab)) { setReading(true); scrollAnchor = y }
        else if (reading && (scrollAnchor - y > dp(20) || y <= 0)) { setReading(false); scrollAnchor = y }
    }

    /** Non sulle pagine corte, e non con il lettore dello schermo: lì la barra deve restare dov'è. */
    private fun worthReading(tab: Tab): Boolean {
        val v = pages.viewOf(tab.id) ?: return false
        val hidden = v.contentHeight * resources.displayMetrics.density - v.height
        return hidden > dp(BAR * 3) && !(getSystemService(ACCESSIBILITY_SERVICE) as AccessibilityManager).isTouchExplorationEnabled
    }

    private fun setReading(on: Boolean) {
        if (reading == on) return
        reading = on
        readingLock = SystemClock.uptimeMillis() + 450
        if (on) {
            applyInsets()
            bar.animate().translationY(dp(BAR + 30).toFloat()).alpha(0f).setDuration(200).withEndAction { bar.visibility = View.INVISIBLE }.start()
            mini.alpha = 0f
            mini.visibility = View.VISIBLE
            mini.animate().alpha(1f).setDuration(200).withEndAction(null).start()
        } else {
            bar.visibility = View.VISIBLE
            // La pagina si accorcia una volta sola, quando la barra è arrivata.
            bar.animate().translationY(0f).alpha(1f).setDuration(200).withEndAction { if (!reading) { readingLock = SystemClock.uptimeMillis() + 250; applyInsets() } }.start()
            mini.animate().alpha(0f).setDuration(120).withEndAction { mini.visibility = View.GONE }.start()
        }
        placeFloating()
    }

    /** Subito e senza animazioni: cambio di scheda, Home, pagina in errore. */
    private fun stopReading() {
        scrollAnchor = 0
        if (!reading) return
        reading = false
        readingLock = SystemClock.uptimeMillis() + 450
        bar.animate().withEndAction(null).cancel(); mini.animate().withEndAction(null).cancel()
        bar.visibility = View.VISIBLE; bar.translationY = 0f; bar.alpha = 1f
        mini.visibility = View.GONE
        applyInsets()
    }

    // ------------------------------------------------------------------ schede

    internal fun select(tab: Tab, direction: Int = 0) {
        if (state.isLocked(tab.workspace)) return unlockThen(tab.workspace) { select(tab, direction) }
        state.current()?.let { pages.snapshot(it.id) }
        state.select(tab)
        show()
        if (direction != 0) {
            val target: View = if (tab.url == UrlRules.HOME) home else pageHost
            target.translationX = dp(48) * direction.toFloat()
            target.alpha = .4f
            target.animate().translationX(0f).alpha(1f).setDuration(200).start()
        }
    }

    internal fun newTab(url: String = UrlRules.HOME, ws: String = state.activeWorkspace) {
        closeSheet(); closeScreens()
        state.current()?.let { pages.snapshot(it.id) }
        state.addTab(url, ws)
        show()
        if (url == UrlRules.HOME) editAddress()
    }

    /** Chiude una scheda; finché l'avviso è in vista «Annulla» la rimette dov'era, cronologia compresa. */
    internal fun closeTab(id: String) {
        val tab = state.tabs.firstOrNull { it.id == id } ?: return
        val at = state.tabs.indexOf(tab)
        val active = state.activeTab[tab.workspace]
        val alone = state.tabsOf(tab.workspace).size == 1
        // L'ultima scheda vuota non si chiude: al suo posto ne nascerebbe una uguale.
        if (alone && tab.url == UrlRules.HOME && !state.isIncognito(tab.workspace)) return refreshScreen()
        // Beta 0.55: in incognito niente «Annulla» né schede chiuse; con l'ultima si cancella tutto.
        if (state.isIncognito(tab.workspace)) {
            pages.destroy(id)
            state.closeTab(id)
            if (state.workspace(BrowserState.INCOGNITO) == null) { wipeIncognito(); say("Incognito chiuso: pagine e cookie cancellati", R.drawable.ic_incognito) }
            show(); refreshScreen(); scheduleSave()
            return
        }
        pages.stash(id)
        val next = state.closeTab(id)
        if (!state.isPrivate(tab.workspace)) HistoryRules.pushClosed(state.closed, tab, System.currentTimeMillis())
        undoable("Scheda chiusa", listOf(at to tab), next.takeIf { alone }, active)
    }

    /** Chiude tutte le schede del workspace, oppure tutte tranne keep. */
    internal fun closeAll(keep: Tab? = null) {
        val ws = keep?.workspace ?: state.activeWorkspace
        if (state.isIncognito(ws) && keep == null) return closeIncognito()
        val active = state.activeTab[ws]
        val closed = state.closeAll(ws, keep?.id)
        if (closed.isEmpty()) return
        closed.forEach { pages.stash(it.second.id) }
        val now = System.currentTimeMillis()
        if (!state.isPrivate(ws)) closed.reversed().forEach { HistoryRules.pushClosed(state.closed, it.second, now) }
        undoable(if (closed.size == 1) "Scheda chiusa" else "${closed.size} schede chiuse", closed, if (keep == null) state.tabsOf(ws).singleOrNull() else null, active)
    }

    private fun undoable(text: String, closed: List<Pair<Int, Tab>>, placeholder: Tab?, active: String?) {
        show()
        refreshScreen()
        say(text, action = "Annulla" to {
            state.restoreTabs(closed, placeholder, active)
            state.closed.removeAll { c -> closed.any { it.second.id == c.id } }
            show(); refreshScreen()
        }, ms = 6000) { closed.forEach { pages.keepClosed(it.second.id) } }
        scheduleSave()
    }

    /** Beta 0.52: riapre una scheda chiusa, con la sua cronologia se è fra le ultime. */
    internal fun reopen(c: ClosedTab) {
        closeSheet(); closeScreens()
        state.current()?.let { pages.snapshot(it.id) }
        state.reopen(c)
        show()
        scheduleSave()
    }

    /** Beta 0.52: un link aperto dietro, nella scheda dopo quella aperta, con «Apri» per andarci. */
    internal fun openBehind(url: String) {
        val t = state.addTab(url, select = false)
        updateBar(); scheduleSave()
        if (stack.lastOrNull() == Screen.TABS) refreshScreen()
        say("Aperta in una scheda dietro", R.drawable.ic_tab_new, action = "Apri" to { closeSheet(); closeScreens(); select(t) })
    }

    internal fun navigate(text: String) {
        val url = UrlRules.toUrl(text, state.settings.searchEngine) ?: return
        val tab = state.current() ?: return
        closeSheet(); closeScreens()
        pages.load(tab, url)
        show()
    }

    internal fun goHome() {
        pages.goHome(state.current() ?: return)
        show()
    }

    /** Prima la foto della pagina aperta (finché è visibile), poi la griglia. */
    internal fun openTabs() {
        closeSheet()
        screens.tabQuery = ""
        val cur = state.current() ?: return
        pages.snapshot(cur.id) { openScreen(Screen.TABS) }
    }

    internal fun toggleBookmark(tab: Tab) {
        val starred = state.isBookmarked(tab.url)
        if (starred) state.removeBookmark(tab.url) else state.addBookmark(tab.url, tab.title.ifBlank { UrlRules.displayHost(tab.url) })
        say(if (starred) "Tolto dai preferiti" else "Aggiunto ai preferiti")
        scheduleSave(); link.sync()
    }

    internal fun share(tab: Tab) {
        startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, tab.url).putExtra(Intent.EXTRA_SUBJECT, tab.title), "Condividi"))
    }

    // ------------------------------------------------------------------ Pages.Listener

    override fun onPageChanged(tab: Tab) {
        if (tab.id == state.current()?.id) updateBar()
        if (!state.isPrivate(tab.workspace)) HistoryRules.setTitle(state.history, tab.url, tab.title)
        if (pwChip != null && (tab.id != state.current()?.id || SyncRules.originOf(tab.url) != pwChipOrigin)) hidePwChip()
        scheduleSave()
    }

    override fun onPageProblem(tab: Tab) {
        if (tab.id != state.current()?.id) return
        // Se VARCO non è in vista si ricarica quando ci torni: la memoria serve all'app che stai usando.
        if (resumed) show() else staleWhilePaused = true
    }

    override fun onNotice(text: String) = say(text)

    override fun onVisited(tab: Tab, url: String) {
        if (state.isPrivate(tab.workspace)) return
        HistoryRules.add(state.history, url, tab.title, System.currentTimeMillis())
        scheduleSave()
    }

    // ------------------------------------------------------------------ tenere premuto (Beta 0.52)

    override fun onLongPress(tab: Tab, view: WebView): Boolean {
        val hit = view.hitTestResult
        val extra = hit.extra?.takeIf { it.isNotEmpty() }
        when (hit.type) {
            WebView.HitTestResult.SRC_ANCHOR_TYPE -> sheets.longPress(tab, extra, null)
            WebView.HitTestResult.IMAGE_TYPE -> sheets.longPress(tab, null, extra)
            WebView.HitTestResult.SRC_IMAGE_ANCHOR_TYPE -> {
                // Un'immagine dentro un link: l'indirizzo del link lo dà la pagina, con un messaggio.
                val reply = Handler(Looper.getMainLooper()) { msg ->
                    sheets.longPress(tab, msg.data.getString("url")?.takeIf { it.isNotEmpty() }, extra ?: msg.data.getString("src"))
                    true
                }
                view.requestFocusNodeHref(reply.obtainMessage())
            }
            else -> return false
        }
        view.performHapticFeedback(android.view.HapticFeedbackConstants.LONG_PRESS)
        return true
    }

    internal fun copyText(label: String, text: String, notice: String) {
        clipboard.setPrimaryClip(ClipData.newPlainText(label, text))
        // Da Android 13 il sistema mostra già cosa hai copiato.
        if (Build.VERSION.SDK_INT < 33) say(notice)
    }

    internal fun shareText(text: String) {
        startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), "Condividi"))
    }

    // ------------------------------------------------------------------ trova nella pagina (Beta 0.52)

    private lateinit var findBar: LinearLayout
    private lateinit var findField: EditText
    private lateinit var findCount: TextView
    private var finding = false
    private var findTab: String? = null

    private fun buildFindBar() {
        val c = ui.c
        findField = ui.edit("Trova nella pagina").apply {
            imeOptions = android.view.inputmethod.EditorInfo.IME_ACTION_SEARCH or android.view.inputmethod.EditorInfo.IME_FLAG_NO_EXTRACT_UI
            addTextChangedListener(object : android.text.TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, n: Int) {}
                override fun onTextChanged(s: CharSequence?, a: Int, b: Int, n: Int) {}
                override fun afterTextChanged(s: android.text.Editable?) {
                    val tab = state.current() ?: return
                    if (finding) pages.find(tab, s?.toString().orEmpty())
                }
            })
            setOnEditorActionListener { _, _, _ -> state.current()?.let { pages.findNext(it, true) }; true }
        }
        findCount = ui.label("", 13.5f, c.muted).apply { accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE; setPadding(dp(6), 0, dp(4), 0) }
        val field = ui.row(ui.icon(R.drawable.ic_search, 17, c.muted).apply { (layoutParams as LinearLayout.LayoutParams).marginEnd = dp(10) }).apply {
            addView(findField, ui.lp(0, dp(48), 1f))
            addView(findCount)
            setPadding(dp(12), 0, dp(4), 0)
        }
        findBar = ui.row().apply {
            background = ui.round(c.tile, 22f, c.edge2)
            setPadding(dp(5), dp(5), dp(5), dp(5))
            isClickable = true
            visibility = View.GONE
            addView(field, ui.lp(0, dp(48), 1f))
            addView(ui.iconButton(R.drawable.ic_up, "Risultato precedente") { state.current()?.let { pages.findNext(it, false) } })
            addView(ui.iconButton(R.drawable.ic_down, "Risultato successivo") { state.current()?.let { pages.findNext(it, true) } })
            addView(ui.iconButton(R.drawable.ic_close, "Chiudi la ricerca") { stopFind() })
        }
        main.addView(findBar, FrameLayout.LayoutParams(ui.MATCH, ui.WRAP, Gravity.BOTTOM))
    }

    internal fun startFind() {
        val tab = state.current() ?: return
        if (tab.url == UrlRules.HOME || pages.viewOf(tab.id) == null) return
        closeSheet(); closeScreens()
        stopReading()
        finding = true
        findTab = tab.id
        bar.visibility = View.INVISIBLE
        findBar.visibility = View.VISIBLE
        findCount.text = ""
        findField.setText("")
        findField.requestFocus()
        findField.post { (getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager).showSoftInput(findField, InputMethodManager.SHOW_IMPLICIT) }
        applyInsets()
    }

    internal fun stopFind() {
        if (!finding) return
        finding = false
        pages.findClear(state.tabs.firstOrNull { it.id == findTab })
        findTab = null
        hideKeyboard()
        findField.clearFocus()
        findBar.visibility = View.GONE
        bar.visibility = View.VISIBLE
        applyInsets()
    }

    override fun onFound(tab: Tab, active: Int, count: Int) {
        if (!finding || tab.id != findTab) return
        findCount.text = when {
            findField.text.isEmpty() -> ""
            count == 0 -> "nessuno"
            else -> "${active + 1} di $count"
        }
    }

    // ------------------------------------------------------------------ download (Beta 0.52)

    internal val downloadManager get() = getSystemService(DOWNLOAD_SERVICE) as DownloadManager

    override fun onDownload(id: Long, name: String, quiet: Boolean) {
        state.downloads.remove(id)
        state.downloads.add(0, id)
        while (state.downloads.size > 60) state.downloads.removeAt(state.downloads.size - 1)
        scheduleSave()
        if (!quiet) say("Scarico $name", R.drawable.ic_downloads, action = "Vedi" to { openScreen(Screen.DOWNLOADS) })
        if (stack.lastOrNull() == Screen.DOWNLOADS) refreshScreen()
    }

    private val downloadDone = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            val id = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1)
            if (id !in state.downloads) return
            if (stack.lastOrNull() == Screen.DOWNLOADS) refreshScreen()
            val d = DownloadInfo.query(downloadManager, listOf(id)).firstOrNull() ?: return
            when (d.status) {
                DownloadManager.STATUS_SUCCESSFUL -> say("Scaricato: ${d.title}", R.drawable.ic_check, action = "Apri" to { openDownload(d) }, ms = 7000)
                DownloadManager.STATUS_FAILED -> say("Download non riuscito: ${d.title}", R.drawable.ic_warning, action = "Vedi" to { openScreen(Screen.DOWNLOADS) })
            }
        }
    }

    /** Beta 0.56: un file scaricato si apre nel visualizzatore di VARCO; outside = in un'altra app, come prima. */
    internal fun openDownload(d: DownloadInfo, outside: Boolean = false) {
        val uri = try { downloadManager.getUriForDownloadedFile(d.id) } catch (_: Exception) { null }
            ?: return say("Il file non c’è più", R.drawable.ic_warning)
        val mime = downloadManager.getMimeTypeForDownloadedFile(d.id) ?: "*/*"
        if (!outside) return ViewerActivity.open(this, uri, mime, d.title)
        try {
            startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: Exception) { say("Nessuna app apre questo file") }
    }

    /** Beta 0.52: liste degli annunci scaricate adesso (dalle Impostazioni, o appena acceso il blocco). */
    internal fun updateAds(quiet: Boolean) {
        if (ads.updating) return
        ads.update { ok ->
            if (stack.lastOrNull() == Screen.SETTINGS) refreshScreen()
            if (!quiet || !ok) say(if (ok) "Liste degli annunci aggiornate" else "Non riesco a scaricare le liste: riprova quando c’è rete", if (ok) R.drawable.ic_check else R.drawable.ic_warning)
        }
        refreshScreen()
    }

    // ------------------------------------------------------------------ permessi dei siti (Beta 0.52)

    private var permAsk: Pair<Array<String>, (Boolean) -> Unit>? = null

    override fun onSitePermission(tab: Tab, origin: String, kinds: List<String>, answer: (List<String>) -> Unit, cancel: (Runnable) -> Unit) {
        // Concedere vuol dire anche il permesso di Android a VARCO: se manca lo si chiede, una volta.
        val grant = { allowed: List<String> ->
            if (allowed.isEmpty()) answer(emptyList())
            else androidPermission(allowed) { ok -> answer(if (ok) allowed else allowed.filter { hasAndroidPermission(it) }) }
        }
        when (PermRules.decided(state.sitePerms, origin, kinds)) {
            true -> return grant(kinds)
            false -> return answer(emptyList())
            null -> {}
        }
        if (tab.id != state.current()?.id || !resumed) return answer(emptyList())
        val done = sheets.askPermission(origin, kinds) { allow, remember ->
            if (remember) { PermRules.remember(state.sitePerms, origin, kinds, allow); scheduleSave() }
            grant(if (allow) kinds else emptyList())
        }
        // Il sito ha smesso di aspettare (pagina chiusa o cambiata): la domanda se ne va.
        cancel(Runnable { done() })
    }

    private fun androidNames(kind: String) = when (kind) {
        "camera" -> arrayOf(Manifest.permission.CAMERA)
        "mic" -> arrayOf(Manifest.permission.RECORD_AUDIO)
        else -> arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)
    }

    private fun hasAndroidPermission(kind: String) = androidNames(kind).any { checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }

    private fun androidPermission(kinds: List<String>, done: (Boolean) -> Unit) {
        val missing = kinds.filter { !hasAndroidPermission(it) }.flatMap { androidNames(it).toList() }.toTypedArray()
        if (missing.isEmpty()) return done(true)
        permAsk?.second?.invoke(false)
        permAsk = missing to done
        requestPermissions(missing, PERM_REQUEST)
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode != PERM_REQUEST) return
        val ask = permAsk ?: return
        permAsk = null
        val ok = grantResults.isNotEmpty() && grantResults.any { it == PackageManager.PERMISSION_GRANTED }
        if (!ok) say("Android non ha dato il permesso a VARCO: lo puoi concedere dalle impostazioni del telefono", R.drawable.ic_warning, ms = 7000)
        ask.second(ok)
    }

    override fun onProgress(tab: Tab, progress: Int) {
        if (tab.id != state.current()?.id) return
        val loading = progress in 1..99 && tab.url != UrlRules.HOME && pages.errors[tab.id] == null
        this.progress.animate().cancel()
        if (loading) {
            this.progress.alpha = 1f
            this.progress.animate().scaleX(progress / 100f).setDuration(160).withEndAction(null).start()
        } else if (this.progress.alpha > 0f) {
            this.progress.animate().scaleX(1f).alpha(0f).setDuration(260).withEndAction { this.progress.scaleX = 0f }.start()
        }
    }

    override fun onOpenTab(url: String?, from: Tab, transport: Message?) {
        state.current()?.let { pages.snapshot(it.id) }
        val tab = state.addTab(url ?: "about:blank", from.workspace)
        if (transport != null) pages.adopt(tab, transport)
        show()
    }

    override fun onFullscreen(view: View?, callback: WebChromeClient.CustomViewCallback?) {
        val controller = window.insetsController
        fullscreen.removeAllViews()
        fullscreenCallback = callback
        if (view != null) {
            fullscreen.addView(view, FrameLayout.LayoutParams(ui.MATCH, ui.MATCH))
            fullscreen.visibility = View.VISIBLE
            controller?.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            controller?.hide(WindowInsets.Type.systemBars())
        } else {
            fullscreen.visibility = View.GONE
            controller?.show(WindowInsets.Type.systemBars())
        }
    }

    override fun onFileChooser(callback: ValueCallback<Array<Uri>>, params: WebChromeClient.FileChooserParams): Boolean {
        fileCallback?.onReceiveValue(null)
        fileCallback = callback
        return try {
            @Suppress("DEPRECATION")
            startActivityForResult(params.createIntent(), FILE_REQUEST)
            true
        } catch (_: Exception) {
            fileCallback = null
            false
        }
    }

    @Deprecated("Activity semplice, senza androidx")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        @Suppress("DEPRECATION")
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == FILE_REQUEST) {
            fileCallback?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
            fileCallback = null
        }
        if (requestCode == EXPORT_PW && resultCode == RESULT_OK) data?.data?.let { writePasswords(it) }
        if (requestCode == OPEN_FILE && resultCode == RESULT_OK) data?.data?.let { ViewerActivity.open(this, it, data.type) }
        if (requestCode == FILES_TO_PC && resultCode == RESULT_OK && data != null) {
            val uris = data.clipData?.let { c -> (0 until c.itemCount).map { c.getItemAt(it).uri } } ?: listOfNotNull(data.data)
            sendFilesToPc(uris)
        }
    }

    // ------------------------------------------------------------------ indietro e link da altre app

    internal fun handleBack() {
        val tab = state.current()
        val view = tab?.let { pages.viewOf(it.id) }
        when {
            fullscreen.visibility == View.VISIBLE -> fullscreenCallback?.onCustomViewHidden() ?: onFullscreen(null, null)
            sheet != null -> closeSheet()
            finding && stack.isEmpty() -> stopFind()
            stack.isNotEmpty() -> backScreen()
            tab == null -> moveTaskToBack(true)
            // Dalla Home aperta col suo pulsante si torna alla pagina che c'era.
            tab.url == UrlRules.HOME -> if (pages.backFromHome(tab)) show() else moveTaskToBack(true)
            view != null && view.canGoBack() -> { pages.errors.remove(tab.id); view.goBack(); show() }
            else -> {
                // Niente più cronologia: la scheda torna alla Home invece di chiudere VARCO.
                pages.destroy(tab.id)
                tab.url = UrlRules.HOME
                tab.title = ""
                show()
            }
        }
    }

    /** true se l'intent ha aperto qualcosa. */
    private fun handleIntent(intent: Intent?): Boolean {
        intent ?: return false
        val url = when (intent.action) {
            Intent.ACTION_VIEW -> intent.dataString?.takeIf(UrlRules::isWebUrl)
            Intent.ACTION_WEB_SEARCH -> intent.getStringExtra(SearchManager.QUERY)?.let { UrlRules.toUrl(it, state.settings.searchEngine) }
            Intent.ACTION_SEND -> intent.getStringExtra(Intent.EXTRA_TEXT)?.let { text ->
                Regex("https?://\\S+").find(text)?.value ?: UrlRules.toUrl(text, state.settings.searchEngine)
            }
            else -> null
        } ?: return false
        intent.action = null
        state.current()?.let { pages.snapshot(it.id) }
        // Se la scheda aperta è una Home vuota la riuso, altrimenti scheda nuova.
        val cur = state.current()
        // Beta 0.55: i link dalle altre app non finiscono in incognito.
        if (cur != null && cur.url == UrlRules.HOME && pages.viewOf(cur.id) == null && !state.isIncognito()) pages.load(cur, url) else state.addTab(url, state.normalWorkspace())
        return true
    }

    // ------------------------------------------------------------------ pagine intere

    internal fun openScreen(screen: Screen) {
        closeSheet()
        // Se è già aperta più sotto ci si torna, invece di aprirne una seconda.
        val at = stack.indexOf(screen)
        if (at < 0) stack += screen else while (stack.size > at + 1) stack.removeAt(stack.size - 1)
        drawScreen(0, animate = true)
    }

    internal fun backScreen() {
        if (stack.isNotEmpty()) stack.removeAt(stack.size - 1)
        if (stack.isEmpty()) closeScreens() else drawScreen(0)
    }

    internal fun closeScreens() {
        if (stack.isEmpty() && screenLayer.visibility != View.VISIBLE) return
        stack.clear()
        hideKeyboard()
        screenLayer.removeAllViews()
        screenLayer.visibility = View.GONE
        updateHidden()
        applyInsets()
        if (state.current()?.url == UrlRules.HOME) buildHome()
    }

    /** Ridisegna la pagina intera aperta, senza perdere il punto in cui eri. */
    internal fun refreshScreen() {
        if (stack.isNotEmpty()) drawScreen(screenLayer.findViewWithTag<View>(Ui.SCROLL)?.scrollY ?: 0)
    }

    private fun drawScreen(scrollTo: Int, animate: Boolean = false) {
        val view = screens.build(stack.last())
        screenLayer.removeAllViews()
        screenLayer.addView(view, FrameLayout.LayoutParams(ui.MATCH, ui.MATCH))
        screenLayer.visibility = View.VISIBLE
        screenSign = linkSign()
        updateHidden()
        applyInsets()
        if (scrollTo > 0) view.findViewWithTag<View>(Ui.SCROLL)?.addOnLayoutChangeListener(object : View.OnLayoutChangeListener {
            override fun onLayoutChange(v: View, l: Int, t: Int, r: Int, b: Int, ol: Int, ot: Int, or: Int, ob: Int) {
                v.removeOnLayoutChangeListener(this)
                v.scrollTo(0, scrollTo)
            }
        })
        if (animate) {
            view.alpha = 0f
            view.translationY = dp(10).toFloat()
            view.animate().alpha(1f).translationY(0f).setDuration(160).start()
        }
    }

    /** Ciò che sta sotto il lettore dello schermo non lo legge. */
    private fun updateHidden() {
        val hide = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        val auto = View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
        main.importantForAccessibility = if (stack.isNotEmpty() || sheet != null) hide else auto
        screenLayer.importantForAccessibility = if (sheet != null) hide else auto
    }

    // ------------------------------------------------------------------ pannelli dal basso

    /** focus = il campo in cui si scrive subito (apre la tastiera). */
    internal fun openSheet(content: View, name: String, focus: EditText? = null, onClose: (() -> Unit)? = null) {
        val animate = sheet == null
        runSheetClose()
        sheetClose = onClose
        sheetLayer.removeAllViews()
        if (focus == null) hideKeyboard()
        val r = dp(24).toFloat()
        val panel = ui.column().apply {
            background = GradientDrawable().apply {
                setColor(ui.c.tile)
                cornerRadii = floatArrayOf(r, r, r, r, 0f, 0f, 0f, 0f)
                setStroke(dp(1), ui.c.edge2)
            }
            isClickable = true
            accessibilityPaneTitle = name
            addView(content, ui.lp(ui.MATCH, ui.WRAP, 1f))
        }
        val wide = resources.displayMetrics.widthPixels > dp(640)
        sheetLayer.addView(panel, FrameLayout.LayoutParams(if (wide) dp(600) else ui.MATCH, ui.WRAP, Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL))
        sheet = panel
        updateHidden()
        applyInsets()
        sheetLayer.visibility = View.VISIBLE
        if (animate) {
            sheetLayer.alpha = 0f
            panel.translationY = dp(40).toFloat()
            panel.animate().translationY(0f).setDuration(200).start()
        }
        sheetLayer.animate().alpha(1f).setDuration(140).start()
        if (focus != null) {
            focus.requestFocus()
            focus.post { (getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager).showSoftInput(focus, InputMethodManager.SHOW_IMPLICIT) }
        }
    }

    /** Ciò che deve succedere quando un pannello se ne va senza risposta (es. una domanda di permesso = no). */
    private var sheetClose: (() -> Unit)? = null
    private fun runSheetClose() { val f = sheetClose; sheetClose = null; f?.invoke() }

    internal fun closeSheet() {
        if (sheet == null) return
        sheet = null
        runSheetClose()
        hideKeyboard()
        sheetLayer.animate().cancel()
        sheetLayer.removeAllViews()
        sheetLayer.visibility = View.GONE
        updateHidden()
        applyInsets()
    }

    private fun hideKeyboard() {
        (getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager).hideSoftInputFromWindow(root.windowToken, 0)
    }

    // ------------------------------------------------------------------ avvisi

    private var snack: View? = null
    /** Il pannello aperto quando è nato l'avviso. */
    private var snackSheet: View? = null
    private var snackGone: (() -> Unit)? = null
    private val snackTimer = Runnable { dropSnack() }

    private fun dropSnack() {
        handler.removeCallbacks(snackTimer)
        snack?.let { stage.removeView(it) }
        snack = null
        val gone = snackGone
        snackGone = null
        gone?.invoke()
        placeFloating()
    }

    /**
     * Un avviso in basso, uno alla volta, con al massimo due azioni. busy = in corso, resta finché non arriva l'esito.
     * gone parte quando l'avviso se ne va senza che tu abbia toccato un'azione.
     */
    internal fun say(text: String, icon: Int = 0, busy: Boolean = false, action: Pair<String, () -> Unit>? = null,
                     second: Pair<String, () -> Unit>? = null, ms: Long = 4500, gone: (() -> Unit)? = null) {
        dropSnack()
        val c = ui.c
        val card = ui.row().apply {
            background = ui.round(c.text, 17f)
            setPadding(dp(16), dp(5), dp(if (action != null) 6 else 16), dp(5))
            minimumHeight = dp(54)
            isClickable = true
            accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
        }
        if (busy) card.addView(ProgressBar(this).apply { indeterminateTintList = ColorStateList.valueOf(c.ground) }, ui.lp(dp(20), dp(20)).apply { marginEnd = dp(12) })
        else if (icon != 0) card.addView(ui.icon(icon, 19, c.ground).apply { (layoutParams as LinearLayout.LayoutParams).marginEnd = dp(12) })
        card.addView(ui.label(text, 14.5f, c.ground).apply {
            maxLines = 3; ellipsize = TextUtils.TruncateAt.END
            setLineSpacing(0f, 1.15f); setPadding(0, dp(6), 0, dp(6))
        }, ui.lp(0, ui.WRAP, 1f))
        for (a in listOfNotNull(second, action)) card.addView(ui.label(a.first, 14.5f, c.ground, bold = true).apply {
            gravity = Gravity.CENTER
            background = ui.pressable(0, 12f)
            setPadding(dp(13), 0, dp(13), 0)
            minHeight = dp(46)
            setOnClickListener { snackGone = null; dropSnack(); a.second() }
        })
        snack = card
        snackSheet = sheet
        snackGone = gone
        stage.addView(card, FrameLayout.LayoutParams(ui.MATCH, ui.WRAP, Gravity.BOTTOM).apply { leftMargin = dp(8); rightMargin = dp(8) })
        placeFloating()
        card.translationY = dp(20).toFloat(); card.alpha = 0f
        card.animate().translationY(0f).alpha(1f).setDuration(180).start()
        handler.postDelayed(snackTimer, if (busy) 60_000 else ms)
    }

    // ------------------------------------------------------------------ aspetto

    /** Tema, modalità o barra nuovi: si ricostruisce tutto, restando nella pagina in cui sei. */
    internal fun setLook(theme: VarcoTheme = ui.theme, mode: String = ui.mode, bar: String = state.settings.bar) {
        state.settings.theme = theme.id
        state.settings.mode = mode
        state.settings.bar = bar
        val at = screenLayer.findViewWithTag<View>(Ui.SCROLL)?.scrollY ?: 0
        dropSnack()
        pageHost.removeAllViews()
        ui.use(theme, mode)
        build()
        root.requestApplyInsets()
        show()
        if (stack.isNotEmpty()) drawScreen(at)
    }

    // ------------------------------------------------------------------ salvataggio

    private val saveRunnable = Runnable { save() }
    internal fun scheduleSave() {
        handler.removeCallbacks(saveRunnable)
        handler.postDelayed(saveRunnable, 800)
    }

    private fun save() {
        handler.removeCallbacks(saveRunnable)
        Shared.save()
    }

    // ------------------------------------------------------------------ appunti

    private val clipboard get() = getSystemService(CLIPBOARD_SERVICE) as ClipboardManager

    internal fun clipText(): String = clipboard.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(this)?.toString().orEmpty().trim()

    /** C'è un link negli appunti? Da Android 12 lo si chiede senza leggerli, così non compare l'avviso «VARCO ha incollato…». */
    internal fun hasCopiedLink(): Boolean = try {
        val d = clipboard.primaryClipDescription
        when {
            d == null || !d.hasMimeType("text/*") -> false
            Build.VERSION.SDK_INT >= 31 -> d.classificationStatus == ClipDescription.CLASSIFICATION_COMPLETE && d.getConfidenceScore(TextClassifier.TYPE_URL) > .5f
            else -> UrlRules.isWebUrl(clipText())
        }
    } catch (_: Exception) { false }

    internal fun openCopiedLink() {
        val text = clipText()
        val url = Regex("https?://\\S+").find(text)?.value ?: text
        if (url.isBlank()) say("Negli appunti non c’è un link") else navigate(url)
    }

    // ------------------------------------------------------------------ collegamento col PC (Beta 0.31)

    /** Le schede mandate adesso: di queste si dice l'esito per esteso. Le altre erano in coda da prima. */
    private val sending = mutableSetOf<String>()
    private var lateArrivals = 0
    internal var checking = false
        private set

    internal fun targetLabel(target: String): String = when {
        target == "tab" -> "Scheda nuova"
        target == "window" -> "Finestra nuova"
        target == "ask" -> "Chiedi sul PC"
        target.startsWith("ws:") -> target.removePrefix("ws:")
        else -> target
    }

    internal fun pcState(): String = when {
        state.link == null -> "non collegato"
        state.outbox.isNotEmpty() -> "${state.outbox.size} in coda"
        link.reachable -> "raggiungibile"
        link.relayOk -> "via internet"
        else -> "non raggiungibile"
    }

    private fun quickSendToPc() {
        val pc = state.link
        val tab = state.current()
        when {
            pc == null -> openScreen(Screen.PAIR)
            tab == null || tab.url == UrlRules.HOME -> say("Apri una pagina da mandare al PC")
            else -> sendToPc(tab, pc.lastTarget)
        }
    }

    /** Beta 0.52: un link (tenuto premuto), senza scheda: parte con l'ultima destinazione scelta. */
    internal fun sendUrlToPc(url: String, title: String = "") {
        val pc = state.link ?: return openScreen(Screen.PAIR)
        if (!UrlRules.isWebUrl(url)) return say("Questo link non si può mandare")
        say("Mando al PC…", busy = true)
        val out = OutTab(LinkRules.newId(), url, title, 0.0, 0.0, pc.lastTarget)
        sending += out.id
        link.send(out)
        scheduleSave()
    }

    /** Legge dove sei nella pagina (scroll, minuto del video), poi la mette in coda per il PC. L'esito arriva in onSendResult. */
    internal fun sendToPc(tab: Tab, target: String) {
        val pc = state.link ?: return openScreen(Screen.PAIR)
        if (!UrlRules.isWebUrl(tab.url)) return say("Questa pagina non si può mandare")
        pc.lastTarget = target
        say("Mando al PC…", busy = true)
        val view = pages.viewOf(tab.id)?.takeIf { pages.errors[tab.id] == null }
        var done = false
        val enqueue = { scroll: Double, time: Double ->
            if (!done) {
                done = true
                val out = OutTab(LinkRules.newId(), tab.url, tab.title, scroll, time, target)
                sending += out.id
                link.send(out)
                scheduleSave()
            }
        }
        if (view == null) return enqueue(0.0, 0.0)
        // Una pagina bloccata non risponde: dopo un attimo si manda lo stesso, senza il punto in cui eri.
        handler.postDelayed({ enqueue(0.0, 0.0) }, 1200)
        view.evaluateJavascript(LinkRules.CAPTURE_SCRIPT) { json ->
            val o = runCatching { JSONObject(json) }.getOrNull()
            enqueue(o?.optDouble("scroll", 0.0) ?: 0.0, o?.optDouble("time", 0.0) ?: 0.0)
        }
    }

    override fun onSendResult(tab: OutTab, result: Link.SendResult) {
        scheduleSave()
        if (!sending.remove(tab.id)) {
            // Era in coda da prima. Se ne partono più d'una insieme, un avviso solo.
            lateArrivals++
            handler.removeCallbacks(tellLate)
            handler.postDelayed(tellLate, 250)
            return
        }
        val see = "Vedi" to { openScreen(Screen.PC) }
        when (result) {
            Link.SendResult.PC -> say(if (tab.target == "ask") "Arrivata: scegli sul PC dove aprirla" else "Aperta sul PC · ${targetLabel(tab.target)}", R.drawable.ic_check)
            Link.SendResult.RELAY -> say("Mandata via internet: si apre appena il PC la riceve", R.drawable.ic_check)
            Link.SendResult.QUEUED -> say("Il PC non risponde. È in coda, parte da sola", R.drawable.ic_clock, action = see, ms = 6000)
            Link.SendResult.LATER -> say("L’indirizzo è troppo lungo per passare via internet: parte sulla Wi-Fi di casa", R.drawable.ic_clock, action = see, ms = 7000)
            Link.SendResult.REFUSED -> say("Il PC non può aprire questa pagina", R.drawable.ic_warning)
        }
    }

    private val tellLate = Runnable {
        say(if (lateArrivals == 1) "La scheda in coda è partita per il PC" else "$lateArrivals schede in coda sono partite per il PC", R.drawable.ic_check)
        lateArrivals = 0
    }

    internal fun checkPc() {
        if (checking) return
        checking = true
        refreshScreen()
        link.check {
            checking = false
            if (isDestroyed) return@check
            refreshScreen()
            when {
                state.link == null -> {}
                link.reachable -> say("Il PC risponde", R.drawable.ic_check)
                link.relayOk -> say("Il PC non è su questa rete: le schede passano via internet", R.drawable.ic_check)
                else -> say("Il PC non risponde", R.drawable.ic_warning)
            }
        }
    }

    internal fun pairWith(code: String) {
        say("Mi collego al PC…", busy = true)
        link.pair(code) { ok, message ->
            say(message, if (ok) R.drawable.ic_check else R.drawable.ic_warning, ms = 6000)
            if (!ok) return@pair
            save()
            stack.remove(Screen.PAIR)
            openScreen(Screen.PC)
        }
    }

    internal fun scanPairingCode() {
        val fail = { say("Lettore QR non disponibile: usa «Incolla il codice»") }
        try {
            val options = com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions.Builder()
                .setBarcodeFormats(com.google.mlkit.vision.barcode.common.Barcode.FORMAT_QR_CODE).build()
            com.google.mlkit.vision.codescanner.GmsBarcodeScanning.getClient(this, options).startScan()
                .addOnSuccessListener { code -> code.rawValue?.let(::pairWith) }
                .addOnFailureListener { fail() }
        } catch (_: Throwable) { fail() }
    }

    /** Ciò che si vede del collegamento: se non cambia, la pagina aperta non si ridisegna a ogni controllo. */
    private fun linkSign() = listOf(state.link?.pcName, state.link?.relay, pcState(), link.lastError, state.outbox.map { it.id }, checking).joinToString("|")
    private var screenSign = ""
    private var homeSign = ""

    override fun onLinkChanged() {
        scheduleSave()
        val sign = "${state.link != null}|${state.outbox.size}"
        when (stack.lastOrNull()) {
            Screen.PC, Screen.SETTINGS, Screen.PAIR -> if (linkSign() != screenSign) refreshScreen()
            null -> if (state.current()?.url == UrlRules.HOME && sign != homeSign) buildHome()
            else -> {}
        }
        homeSign = sign
    }

    override fun onUnpaired(reason: String) {
        sending.clear()
        say(reason, R.drawable.ic_warning, action = "Collega" to { openScreen(Screen.PAIR) }, ms = 9000)
        save()
        refreshScreen()
    }

    /** Schede dal PC: si aprono dietro (nel workspace in cui sei) e compare un avviso con "Apri". */
    override fun onIncoming(tabs: List<Link.Incoming>) {
        val created = tabs.map { inc ->
            val t = state.addTab(LinkRules.withTime(inc.url, inc.time), state.normalWorkspace(), select = false)
            t.title = inc.title
            if (inc.scroll > 0.01 || inc.time >= 5) pages.restore[t.id] = inc.scroll to inc.time
            t
        }
        updateBar()
        scheduleSave()
        if (created.isEmpty()) return
        if (stack.lastOrNull() == Screen.TABS) refreshScreen()
        val pcName = state.link?.pcName ?: "PC"
        say(if (created.size == 1) "Da $pcName: ${created[0].label()}" else "${created.size} schede da $pcName", R.drawable.ic_pc, action = "Apri" to {
            if (created.size == 1) { closeSheet(); closeScreens(); select(created[0]) } else openTabs()
        }, ms = 8000)
    }

    override fun onSynced(bookmarks: Boolean, passwords: Boolean) {
        scheduleSave()
        if (!bookmarks) return
        if (stack.lastOrNull() == Screen.BOOKMARKS) refreshScreen()
        else if (stack.isEmpty() && state.current()?.url == UrlRules.HOME) buildHome()
    }

    // ------------------------------------------------------------------ testo, file, schede e tema del PC (Beta 0.53)

    /** Ciò che è arrivato dal PC mentre VARCO era chiuso (o in primo piano c'era «Manda al PC»). */
    private fun takeParked() {
        val p = Shared.Parked
        if (p.tabs.isNotEmpty()) { val t = p.tabs.toList(); p.tabs.clear(); onIncoming(t) }
        if (p.texts.isNotEmpty()) { val t = p.texts.toList(); p.texts.clear(); onIncomingText(t) }
        if (p.files.isNotEmpty()) { val f = p.files.toList(); p.files.clear(); onFileOffers(f) }
    }

    override fun onIncomingText(texts: List<String>) {
        val pcName = state.link?.pcName ?: "PC"
        val text = texts.last()
        say("Testo da $pcName: ${text.replace('\n', ' ').take(80)}", R.drawable.ic_notes, action = "Copia" to { copyText("Testo dal PC", text, "Testo copiato") },
            second = if (Regex("^https?://\\S+$").matches(text.trim())) "Apri" to { newTab(text.trim()) } else null, ms = 12000)
    }

    override fun onFileOffers(offers: List<Link.FileOffer>) {
        Shared.offers.removeAll { o -> offers.any { it.id == o.id } }
        Shared.offers += offers
        if (stack.lastOrNull() == Screen.PC) refreshScreen()
        val pcName = state.link?.pcName ?: "PC"
        val first = offers.first()
        say(if (offers.size == 1) "$pcName ti manda ${first.name} (${DownloadInfo.size(first.size)})" else "$pcName ti manda ${offers.size} file", R.drawable.ic_downloads,
            action = if (offers.size == 1) "Scarica" to { downloadOffer(first) } else "Vedi" to { openScreen(Screen.PC) }, ms = 12000)
    }

    /** Un file offerto dal PC finisce in Download/VARCO. */
    internal fun downloadOffer(o: Link.FileOffer) {
        val uri = Files.createDownload(this, o.name, null) ?: return say("Non riesco a creare il file in Download", R.drawable.ic_warning)
        say("Scarico ${o.name}…", busy = true, ms = 10 * 60_000L)
        link.fetchFile(o, { (if (uri.scheme == "file") java.io.File(uri.path!!).outputStream() else contentResolver.openOutputStream(uri)) ?: throw IllegalStateException("Download non scrivibile") }, { _, _ -> }) { error ->
            Files.finishDownload(this, uri, error == null)
            if (error != null) return@fetchFile say(error, R.drawable.ic_warning, ms = 8000)
            Shared.offers.removeAll { it.id == o.id }
            if (stack.lastOrNull() == Screen.PC) refreshScreen()
            say("${o.name} è in Download/VARCO", R.drawable.ic_check, action = "Apri" to { openUri(uri, contentResolver.getType(uri)) }, ms = 8000)
        }
    }

    private fun openUri(uri: Uri, mime: String?) {
        if (uri.scheme == "content" || uri.scheme == "file") return ViewerActivity.open(this, uri, mime)
        try { startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, mime ?: "*/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)) }
        catch (_: Exception) { say("Nessuna app apre questo file") }
    }

    /** Gli appunti del telefono al PC (solo in casa). */
    internal fun sendClipboardToPc() {
        val text = clipText().trim()
        if (text.isEmpty()) return say("Negli appunti non c’è testo")
        say("Mando al PC…", busy = true)
        link.sendText(text) { error -> if (error == null) say("Testo mandato a ${state.link?.pcName ?: "PC"}", R.drawable.ic_check) else say(error, R.drawable.ic_warning, ms = 8000) }
    }

    internal fun pickFilesForPc() {
        val pick = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
        try { @Suppress("DEPRECATION") startActivityForResult(pick, FILES_TO_PC) } catch (_: Exception) { say("Non trovo un’app per scegliere i file") }
    }

    internal fun sendFilesToPc(uris: List<Uri>) {
        val files = uris.take(20).mapNotNull { Files.describe(this, it) }
        if (files.isEmpty()) return say("Non riesco a leggere questi file", R.drawable.ic_warning)
        val name = if (files.size == 1) files[0].name else "${files.size} file"
        say("Mando $name al PC…", busy = true, ms = 10 * 60_000L)
        link.sendFiles(files, { Files.open(this, it) }, { _, _ -> }) { error ->
            if (error == null) say("$name sul PC, in Download\\VARCO dal telefono", R.drawable.ic_check, ms = 6000) else say(error, R.drawable.ic_warning, ms = 8000)
        }
    }

    override fun onPcTabs() {
        when (stack.lastOrNull()) {
            Screen.PC -> refreshScreen()
            null -> if (state.current()?.url == UrlRules.HOME) buildHome()
            else -> {}
        }
    }

    override fun onPcLook() { if (state.settings.followPc) followPc() }

    /** Tema e modalità del PC, se «Uguale al PC» è acceso e il PC li ha detti. Un tema che il telefono non ha lascia quello di adesso. */
    private fun followedLook(): Pair<VarcoTheme, String>? {
        val pc = state.link ?: return null
        if (!state.settings.followPc || pc.pcMode.isEmpty()) return null
        val th = Themes.ALL.firstOrNull { it.id == pc.pcTheme } ?: Themes.byId(state.settings.theme)
        return th to (pc.pcMode.takeIf { it in Themes.MODES } ?: state.settings.mode)
    }

    internal fun followPc() {
        val (th, mode) = followedLook() ?: return
        if (th.id != ui.theme.id || mode != ui.mode) setLook(theme = th, mode = mode)
    }

    // ------------------------------------------------------------------ password (Beta 0.33)

    private var pwChip: View? = null
    private var pwChipOrigin = ""

    /** Il sito della pagina, letto da VARCO dall'indirizzo vero della WebView (non da ciò che dice la pagina). */
    private fun originOf(view: WebView) = SyncRules.originOf(view.url)

    override fun onLoginField(tab: Tab, view: WebView, focused: Boolean) {
        if (state.current()?.id != tab.id || tab.url == UrlRules.HOME) return
        val origin = originOf(view)
        if (!focused) { handler.postDelayed({ if (pwChipOrigin == origin) hidePwChip() }, 400); return }
        setReading(false)
        val accounts = vault.accountsFor(origin)
        if (origin.isEmpty() || accounts.isEmpty()) return hidePwChip()
        showPwChip(origin, if (accounts.size == 1) "Accedi come ${accounts[0].user()}" else "Scegli un account (${accounts.size})") {
            vault.unlock(this, SyncRules.hostOf(origin), { say(it) }) {
                val fresh = vault.accountsFor(origin)
                if (fresh.size == 1) fill(tab, view, origin, fresh[0]) else sheets.accounts(origin, fresh) { fill(tab, view, origin, it) }
            }
        }
    }

    private fun showPwChip(origin: String, text: String, onTap: () -> Unit) {
        hidePwChip()
        val chip = ui.row(ui.icon(R.drawable.ic_key, 18, ui.c.accentInk).apply { (layoutParams as LinearLayout.LayoutParams).marginEnd = dp(10) }, ui.line(text, 14.5f)).apply {
            background = ui.pressable(ui.c.tile, 17f, ui.c.edge2)
            setPadding(dp(16), 0, dp(18), 0)
            minimumHeight = dp(48)
            setOnClickListener { onTap() }
        }
        stage.addView(chip, stage.indexOfChild(screenLayer), FrameLayout.LayoutParams(ui.WRAP, ui.WRAP, Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL).apply { leftMargin = dp(16); rightMargin = dp(16) })
        pwChip = chip
        pwChipOrigin = origin
        placeFloating()
    }

    private fun hidePwChip() {
        pwChip?.let { stage.removeView(it) }
        pwChip = null
        pwChipOrigin = ""
    }

    /** Compila nome utente e password. Solo se la pagina è ancora sullo stesso sito di quando hai scelto. */
    private fun fill(tab: Tab, view: WebView, origin: String, entry: PwEntry) {
        hidePwChip()
        if (pages.viewOf(tab.id) !== view || originOf(view) != origin || entry.origin != origin) return say("La pagina è cambiata: tocca di nuovo il campo")
        view.evaluateJavascript("window.__varcoPwFill&&window.__varcoPwFill(${JSONObject.quote(entry.username)},${JSONObject.quote(entry.password)})", null)
        vault.markUsed(entry)
    }

    /** Accesso in due passaggi: il nome utente scritto nella pagina prima della password. */
    private var lastUsername: Triple<String, String, Long>? = null

    override fun onLoginSubmitted(tab: Tab, view: WebView, username: String, password: String) {
        val origin = originOf(view)
        if (origin.isEmpty()) return
        if (password.isEmpty()) { lastUsername = Triple(origin, username, System.currentTimeMillis()); return }
        var user = username
        val before = lastUsername
        if (user.isEmpty() && before != null && before.first == origin && System.currentTimeMillis() - before.third < 10 * 60 * 1000) user = before.second
        val decision = SyncRules.decideSave(vault.live, vault.never, origin, user, password)
        if (decision != "new" && decision != "update") return
        // Beta 0.54: le password nuove vanno in Bitwarden; VARCO non ne salva più (una volta per sito, un promemoria).
        if (decision == "new") {
            if (origin in bitwardenTold) return
            bitwardenTold += origin
            return say("Le password nuove le salva Bitwarden", R.drawable.ic_key, action = "Come" to { openPasswords() }, ms = 6000)
        }
        val host = SyncRules.hostOf(origin)
        say(if (decision == "new") "Salvare la password per $host?" else "Aggiornare la password di $host?", R.drawable.ic_key,
            action = (if (decision == "new") "Salva" else "Aggiorna") to {
                vault.put(origin, user, password)
                state.pwRev++
                scheduleSave(); link.sync()
                say("Password salvata su questo telefono", R.drawable.ic_check)
            },
            second = if (decision == "new") "Mai" to { vault.never += origin; vault.save(); say("Non chiederò più per $host") } else null, ms = 20000)
    }

    /** Le password si vedono solo dopo lo sblocco del telefono (se non ce ne sono, la pagina spiega Bitwarden e basta). */
    internal fun openPasswords() {
        closeSheet()
        if (vault.live.isEmpty()) return openScreen(Screen.PASSWORDS)
        vault.unlock(this, "Le tue password salvate", { say(it) }) { openScreen(Screen.PASSWORDS) }
    }

    /** Beta 0.56: «Apri un file…»: qualunque file del telefono, nel visualizzatore. */
    internal fun pickFileToOpen() {
        closeSheet()
        val pick = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
        try { @Suppress("DEPRECATION") startActivityForResult(pick, OPEN_FILE) } catch (_: Exception) { say("Non trovo i file del telefono") }
    }

    // ------------------------------------------------------------------ incognito e workspace con password (Beta 0.55)

    internal fun newIncognito(url: String = UrlRules.HOME) {
        closeSheet(); closeScreens()
        state.current()?.let { if (!state.isPrivate(it.workspace)) pages.snapshot(it.id) }
        state.openIncognito(url)
        show()
        if (url == UrlRules.HOME) editAddress()
    }

    /** Chiude tutte le schede in incognito e cancella cookie e dati dei siti. */
    internal fun closeIncognito() {
        closeSheet()
        state.closeIncognito().forEach { pages.destroy(it.id) }
        wipeIncognito()
        show(); refreshScreen(); scheduleSave()
        say("Incognito chiuso: pagine e cookie cancellati", R.drawable.ic_incognito)
    }

    /** Il profilo si cancella solo quando nessuna pagina in incognito esiste più: le WebView si distruggono un attimo dopo. */
    private fun wipeIncognito() { handler.postDelayed({ if (state.workspace(BrowserState.INCOGNITO) == null) Incognito.wipe() }, 500) }

    /** Entra in un workspace (con la password, se ce l'ha). */
    internal fun goWorkspace(id: String) {
        if (state.isLocked(id)) return unlockThen(id) { goWorkspace(id) }
        if (id == state.activeWorkspace) return
        state.current()?.let { pages.snapshot(it.id) }
        if (!state.isIncognito(id) && state.isIncognito()) state.beforeIncognito = id
        if (state.isIncognito(id) && !state.isIncognito()) state.beforeIncognito = state.activeWorkspace
        state.activeWorkspace = id
        show()
        if (stack.lastOrNull() == Screen.TABS) refreshScreen()
        scheduleSave()
    }

    /** Fallimenti di fila e fino a quando aspettare, per workspace (solo in memoria). */
    private val lockFails = mutableMapOf<String, Int>()
    private val lockWait = mutableMapOf<String, Long>()

    /** Chiede la password (o l'impronta) di un workspace, poi fa then. */
    internal fun unlockThen(id: String, then: () -> Unit) {
        val ws = state.workspace(id) ?: return
        sheets.unlock(ws, { password ->
            val wait = (lockWait[id] ?: 0) - System.currentTimeMillis()
            when {
                wait > 0 -> "Troppi tentativi: riprova fra ${(wait + 999) / 1000} s"
                LockRules.check(password, ws.lock) -> { lockFails.remove(id); state.unlocked += id; closeSheet(); then(); null }
                else -> {
                    val n = (lockFails[id] ?: 0) + 1
                    lockFails[id] = n
                    val w = LockRules.waitAfter(n)
                    if (w > 0) lockWait[id] = System.currentTimeMillis() + w
                    if (w > 0) "Password sbagliata. Riprova fra ${w / 1000} s" else "Password sbagliata"
                }
            }
        }, if (ws.bio && hasStrongBiometric()) ({ bioUnlock("Apri «${ws.name}»") { state.unlocked += id; closeSheet(); then() } }) else null)
    }

    internal fun hasStrongBiometric() = try {
        getSystemService(android.hardware.biometrics.BiometricManager::class.java)?.canAuthenticate(android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_STRONG) ==
            android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS
    } catch (_: Exception) { false }

    /** Solo impronta o volto «forti»: il PIN del telefono non basta, se no chi lo conosce entrerebbe. */
    private fun bioUnlock(title: String, ok: () -> Unit) {
        val prompt = android.hardware.biometrics.BiometricPrompt.Builder(this).setTitle(title)
            .setAllowedAuthenticators(android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_STRONG)
            .setNegativeButton("Usa la password", mainExecutor) { _, _ -> }.build()
        prompt.authenticate(android.os.CancellationSignal(), mainExecutor, object : android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: android.hardware.biometrics.BiometricPrompt.AuthenticationResult) { ok() }
        })
    }

    /** Mette, cambia o toglie la password di un workspace. */
    internal fun setLock(ws: Workspace, password: String?, bio: Boolean) {
        ws.lock = password?.let { LockRules.hash(it) } ?: ""
        ws.bio = password != null && bio
        if (password != null) state.unlocked += ws.id else state.unlocked -= ws.id
        scheduleSave()
        show(); refreshScreen()
    }

    /** Password dimenticata: il workspace si elimina con le sue schede (la password non si può recuperare). */
    internal fun forgetLocked(ws: Workspace) {
        state.tabsOf(ws.id).forEach { pages.destroy(it.id) }
        state.deleteWorkspace(ws.id)
        closeSheet(); show(); refreshScreen(); scheduleSave()
        say("«${ws.name}» eliminato con le sue schede", R.drawable.ic_check)
    }

    // ------------------------------------------------------------------ Bitwarden (Beta 0.54)

    private val bitwardenTold = mutableSetOf<String>()

    /** Esporta: sblocco, poi scegli tu dove salvare il file (Android chiede il posto). */
    internal fun exportPasswords() {
        if (vault.live.isEmpty()) return say("Non ci sono password da esportare")
        vault.unlock(this, "Esporta le password per Bitwarden", { say(it) }) {
            val pick = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("text/csv")
                .putExtra(Intent.EXTRA_TITLE, "VARCO password per Bitwarden.csv")
            try { @Suppress("DEPRECATION") startActivityForResult(pick, EXPORT_PW) } catch (_: Exception) { say("Non trovo dove salvare il file") }
        }
    }

    /** Scrive il CSV dove hai scelto. Solo qui, e solo dopo lo sblocco, le password escono in chiaro. */
    internal fun writePasswords(uri: Uri) {
        val list = vault.live
        try {
            contentResolver.openOutputStream(uri, "wt")?.use { it.write(SyncRules.bitwardenCsv(list).toByteArray(Charsets.UTF_8)) } ?: throw IllegalStateException()
        } catch (_: Exception) { return say("Non riesco a scrivere il file", R.drawable.ic_warning) }
        state.settings.pwExportedAt = System.currentTimeMillis()
        scheduleSave()
        refreshScreen()
        say(if (list.size == 1) "Una password esportata. Importala in Bitwarden, poi elimina il file" else "${list.size} password esportate. Importale in Bitwarden, poi elimina il file", R.drawable.ic_check, ms = 9000)
    }

    /** Cancella tutte le password da VARCO: solo dopo l'esportazione, con conferma e un nuovo sblocco. */
    internal fun deleteAllPasswords() {
        val n = vault.live.size
        if (state.settings.pwExportedAt == 0L) return say("Prima esportale per Bitwarden")
        sheets.confirm(if (n == 1) "Cancellare la password da VARCO?" else "Cancellare tutte le $n password da VARCO?",
            "Non si possono recuperare. Fallo solo dopo averle importate in Bitwarden e controllate.", "Cancella tutte") {
            vault.unlock(this, "Cancella le password da VARCO", { say(it) }) {
                val gone = vault.clearAll()
                state.pwRev++
                scheduleSave()
                refreshScreen()
                say(if (gone == 1) "Password cancellata da VARCO" else "$gone password cancellate da VARCO", R.drawable.ic_check)
            }
        }
    }

    private val bitwardenPackage = "com.x8bit.bitwarden"
    internal fun hasBitwarden() = try { packageManager.getPackageInfo(bitwardenPackage, 0); true } catch (_: Exception) { false }

    /** L'app di Bitwarden se c'è, altrimenti la sua pagina nel Play Store. */
    internal fun openBitwarden() {
        val open = packageManager.getLaunchIntentForPackage(bitwardenPackage)
            ?: Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=$bitwardenPackage"))
        try { startActivity(open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        catch (_: Exception) { openOutside("https://play.google.com/store/apps/details?id=$bitwardenPackage") }
    }

    /** Il Vault web si apre in un altro browser, come sul PC: così i suoi cookie non restano in VARCO. */
    internal fun openOutside(url: String) {
        val view = Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE)
        val chooser = Intent.createChooser(view, "Apri con").putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS, arrayOf(android.content.ComponentName(this, MainActivity::class.java)))
        try { startActivity(chooser) } catch (_: Exception) { say("Non trovo un altro browser") }
    }

    // ------------------------------------------------------------------ aggiornamenti (Beta 0.51)

    internal var checkingUpdate = false
        private set

    internal fun newerVersion(): String? = state.settings.updateVersion.takeIf { UpdateRules.isNewer(it, version) }

    /** Da solo una volta al giorno, e avvisa una volta per ogni versione; dalle Impostazioni risponde sempre. */
    internal fun checkUpdate(manual: Boolean) {
        if (checkingUpdate) return
        checkingUpdate = true
        if (manual) refreshScreen()
        UpdateRules.check { found, ok ->
            checkingUpdate = false
            if (isDestroyed) return@check
            if (ok) {
                state.settings.updateChecked = System.currentTimeMillis()
                state.settings.updateVersion = found?.version ?: ""
                state.settings.updateUrl = found?.url ?: ""
                scheduleSave()
            }
            val newer = newerVersion()
            if (stack.lastOrNull() == Screen.SETTINGS) refreshScreen()
            when {
                newer != null && (manual || state.settings.updateTold != newer) -> {
                    state.settings.updateTold = newer
                    say("C’è VARCO $newer per il telefono", R.drawable.ic_downloads, action = "Scarica" to { downloadUpdate() }, ms = 10000)
                }
                manual && !ok -> say("Non riesco a controllare: riprova quando c’è rete", R.drawable.ic_warning)
                manual -> say("Hai già l’ultima versione", R.drawable.ic_check)
            }
        }
    }

    /** Scarica l'APK in Download; installarlo resta una tua scelta, dalla notifica di Android. */
    internal fun downloadUpdate() {
        if (newerVersion() != null && pages.download(state.settings.updateUrl, mime = "application/vnd.android.package-archive", quiet = true))
            say("Scarico VARCO ${state.settings.updateVersion}. Alla fine tocca la notifica per installarla", R.drawable.ic_downloads, ms = 8000)
    }

    companion object {
        private const val FILE_REQUEST = 42
        private const val PERM_REQUEST = 43
        private const val FILES_TO_PC = 44
        private const val EXPORT_PW = 45
        private const val OPEN_FILE = 46
        /** Altezza della barra in basso (dp): i pulsanti da 48, i margini e la linea di caricamento. */
        private const val BAR = 60
    }
}

/** Come si chiama una scheda nelle liste. */
fun Tab.label(): String = if (url == UrlRules.HOME) "Home" else title.ifBlank { UrlRules.displayHost(url) }
fun Bookmark.label(): String = title.ifBlank { UrlRules.displayHost(url) }
fun PwEntry.user(): String = username.ifBlank { "(senza nome utente)" }
