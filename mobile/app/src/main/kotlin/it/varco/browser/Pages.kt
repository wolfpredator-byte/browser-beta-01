package it.varco.browser

import android.annotation.SuppressLint
import android.app.Activity
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Rect
import android.os.Handler
import android.os.Looper
import android.view.ContextThemeWrapper
import android.view.PixelCopy
import android.net.Uri
import android.net.http.SslError
import android.os.Bundle
import android.os.Environment
import android.os.Message
import android.view.View
import android.webkit.CookieManager
import android.webkit.GeolocationPermissions
import android.webkit.PermissionRequest
import android.webkit.WebResourceResponse
import java.io.ByteArrayInputStream
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicReference
import android.webkit.JavascriptInterface
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.RenderProcessGoneDetail
import android.webkit.SslErrorHandler
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient

/**
 * Beta 0.30: le pagine vive (una WebView per scheda sveglia).
 * Al massimo BrowserState.MAX_AWAKE restano in memoria: le altre "dormono" in un Bundle
 * (indirizzo e cronologia avanti/indietro) e si risvegliano quando le apri.
 */
class Pages(private val activity: Activity, private val state: BrowserState, private val listener: Listener) {
    interface Listener {
        fun onPageChanged(tab: Tab)
        /** Beta 0.51: la pagina non si è aperta, oppure è andata in crash (errors dice perché). */
        fun onPageProblem(tab: Tab)
        /** Beta 0.51: stai scorrendo la pagina (y e yPrima in pixel). */
        fun onPageScroll(tab: Tab, y: Int, before: Int)
        fun onNotice(text: String)
        fun onProgress(tab: Tab, progress: Int)
        fun onOpenTab(url: String?, from: Tab, transport: Message?)
        fun onFullscreen(view: View?, callback: WebChromeClient.CustomViewCallback?)
        fun onFileChooser(callback: ValueCallback<Array<Uri>>, params: WebChromeClient.FileChooserParams): Boolean
        /** Beta 0.33: hai toccato (o lasciato) un campo di accesso. */
        fun onLoginField(tab: Tab, view: WebView, focused: Boolean)
        /** Beta 0.33: hai appena fatto un accesso (o, con password vuota, scritto solo il nome utente). */
        fun onLoginSubmitted(tab: Tab, view: WebView, username: String, password: String)
        /** Beta 0.52: una pagina nuova nella cronologia della scheda (non le ricariche). */
        fun onVisited(tab: Tab, url: String)
        /** Beta 0.52: hai tenuto premuto sulla pagina. true se VARCO ha un menu per ciò che c'è sotto il dito. */
        fun onLongPress(tab: Tab, view: WebView): Boolean
        /** Beta 0.52: risultati di «Trova nella pagina» (active parte da 0). */
        fun onFound(tab: Tab, active: Int, count: Int)
        /** Beta 0.52: un download è partito (id del DownloadManager). */
        fun onDownload(id: Long, name: String, quiet: Boolean)
        /**
         * Beta 0.52: un sito chiede fotocamera, microfono o posizione (kinds di PermRules).
         * answer(i permessi concessi) va chiamata una volta sola; cancel dice che il sito non aspetta più.
         */
        fun onSitePermission(tab: Tab, origin: String, kinds: List<String>, answer: (List<String>) -> Unit, cancel: (Runnable) -> Unit)
    }

    /** Lo script delle password (res/raw/varco_passwords.js), letto una volta. */
    private val passwordScript: String by lazy { activity.resources.openRawResource(R.raw.varco_passwords).bufferedReader().use { it.readText() } }
    private val main = Handler(Looper.getMainLooper())

    /**
     * Il ponte fra lo script delle password e VARCO. Lo può chiamare qualunque riquadro della pagina,
     * quindi non si fida di niente: il sito lo legge VARCO da view.url, e la password non passa mai di qui verso la pagina.
     */
    private inner class PwBridge(val tab: Tab, val view: WebView) {
        @JavascriptInterface fun focus() { main.post { if (awake[tab.id] === view) listener.onLoginField(tab, view, true) } }
        @JavascriptInterface fun blur() { main.post { if (awake[tab.id] === view) listener.onLoginField(tab, view, false) } }
        @JavascriptInterface fun submitted(username: String?, password: String?) {
            val u = (username ?: "").take(200); val p = (password ?: "").take(1000)
            main.post { if (awake[tab.id] === view && p.isNotEmpty()) listener.onLoginSubmitted(tab, view, u, p) }
        }
        @JavascriptInterface fun username(username: String?) {
            val u = (username ?: "").take(200)
            main.post { if (awake[tab.id] === view && u.isNotEmpty()) listener.onLoginSubmitted(tab, view, u, "") }
        }
    }

    private val awake = LinkedHashMap<String, WebView>()
    private val sleeping = HashMap<String, Bundle>()
    val thumbs = HashMap<String, Bitmap>()
    val siteIcons = Icons(activity)
    /** Beta 0.52: il blocco annunci, e quante richieste ha fermato nella pagina aperta di ogni scheda. */
    var ads: AdBlock? = null
    val blocked = ConcurrentHashMap<String, Int>()
    /** Beta 0.52: schede chiuse di cui si tiene la cronologia, per riaprirle com'erano (le ultime CLOSED_KEPT). */
    private val closedKept = ArrayDeque<String>()
    /** Beta 0.51: perché la pagina di una scheda non si vede. */
    enum class Problem { OFFLINE, HOST, TIMEOUT, CERTIFICATE, CRASH, OTHER }
    class PageError(val problem: Problem, val url: String, val at: Long = android.os.SystemClock.uptimeMillis())
    val errors = HashMap<String, PageError>()
    val progress = HashMap<String, Int>()
    /** Beta 0.31: schede arrivate dal PC, da rimettere dov'eri (scroll, minuto del video) appena caricate. */
    val restore = HashMap<String, Pair<Double, Double>>()

    fun viewOf(tabId: String): WebView? = awake[tabId]

    /** Apre un indirizzo in una scheda (anche se è sulla Home o dorme), una volta sola. */
    fun load(tab: Tab, url: String) {
        tab.url = url
        tab.title = ""
        errors.remove(tab.id)
        val fresh = awake[tab.id] == null && sleeping[tab.id] == null
        val view = wake(tab)
        if (!fresh) view.loadUrl(url)
    }

    fun reload(tab: Tab) {
        val failed = errors.remove(tab.id)
        val view = awake[tab.id]
        when {
            view == null -> { wake(tab); listener.onPageChanged(tab) }
            failed != null -> view.loadUrl(failed.url)
            else -> view.reload()
        }
    }

    /**
     * Beta 0.51: la scheda va alla Home ma la pagina resta pronta dietro, così Indietro ci torna.
     * Audio e video si fermano: dalla Home non ci sarebbe modo di farlo.
     */
    fun goHome(tab: Tab) {
        snapshot(tab.id)
        awake[tab.id]?.evaluateJavascript("document.querySelectorAll('video,audio').forEach(m=>m.pause())", null)
        errors.remove(tab.id)
        tab.url = UrlRules.HOME
        tab.title = ""
    }

    /** Dalla Home alla pagina che c'era prima. false se non ce n'era una. */
    fun backFromHome(tab: Tab): Boolean {
        if (awake[tab.id] == null && sleeping[tab.id] == null) return false
        val view = wake(tab)
        val url = (view.url ?: view.copyBackForwardList().currentItem?.url)?.takeIf(UrlRules::isWebUrl) ?: return false
        tab.url = url
        tab.title = view.title?.takeIf { it != url } ?: ""
        return true
    }

    /** La WebView di una scheda: la sveglia se dorme, la crea se non c'è. */
    fun wake(tab: Tab): WebView {
        awake[tab.id]?.let { return it }
        val view = create(tab)
        awake[tab.id] = view
        val saved = sleeping.remove(tab.id)
        if (saved == null || view.restoreState(saved) == null) {
            if (tab.url != UrlRules.HOME) view.loadUrl(tab.url)
        }
        return view
    }

    /** Fa dormire le schede in più, tranne quella aperta. */
    fun trim(activeId: String?) {
        val tabs = awake.keys.mapNotNull { id -> state.tabs.firstOrNull { it.id == id } }
        for (t in BrowserState.toSleep(tabs, activeId)) sleep(t.id)
        // Schede chiuse nel frattempo.
        awake.keys.filter { id -> state.tabs.none { it.id == id } }.forEach { destroy(it) }
    }

    private fun sleep(id: String) {
        val view = awake.remove(id) ?: return
        snapshot(id, view)
        val b = Bundle()
        if (view.saveState(b) != null) sleeping[id] = b
        view.destroyQuietly()
    }

    fun destroy(id: String) {
        awake.remove(id)?.destroyQuietly()
        sleeping.remove(id)
        thumbs.remove(id); progress.remove(id); errors.remove(id); restore.remove(id); blocked.remove(id)
    }

    /** Beta 0.52: la scheda è chiusa davvero, ma la sua cronologia resta per «Schede chiuse» (solo le ultime, poi si libera). */
    fun keepClosed(id: String) {
        awake.remove(id)?.let { v -> Bundle().also { b -> if (v.saveState(b) != null) sleeping[id] = b }; v.destroyQuietly() }
        thumbs.remove(id); progress.remove(id); errors.remove(id); restore.remove(id); blocked.remove(id)
        closedKept.remove(id)
        closedKept.addLast(id)
        while (closedKept.size > CLOSED_KEPT) sleeping.remove(closedKept.removeFirst())
    }

    /** Beta 0.52: cerca nella pagina (testo vuoto = togli i segni). */
    fun find(tab: Tab, text: String) {
        val v = awake[tab.id] ?: return
        if (text.isEmpty()) { v.clearMatches(); listener.onFound(tab, 0, 0) } else v.findAllAsync(text)
    }

    fun findNext(tab: Tab, forward: Boolean) { awake[tab.id]?.findNext(forward) }
    fun findClear(tab: Tab?) { tab?.let { awake[it.id]?.clearMatches() } }

    fun destroyAll() { awake.keys.toList().forEach { awake.remove(it)?.destroyQuietly() } }

    /** Beta 0.51: scheda chiusa ma ancora recuperabile con Annulla: tiene la cronologia, libera la memoria. */
    fun stash(id: String) {
        val view = awake.remove(id) ?: return
        val b = Bundle()
        if (view.saveState(b) != null) sleeping[id] = b
        view.destroyQuietly()
    }

    private fun WebView.destroyQuietly() {
        (parent as? android.view.ViewGroup)?.removeView(this)
        stopLoading()
        destroy()
    }

    /** false quando sopra la pagina c'è qualcosa (griglia, menu, tastiera): la foto prenderebbe quello. */
    var canCapture: () -> Boolean = { true }

    /**
     * Una piccola foto della pagina per la griglia delle schede (un terzo della misura).
     * Copia i pixel dallo schermo (PixelCopy): disegnare la WebView in un Bitmap dà un'immagine nera,
     * perché la pagina la disegna la GPU. Quindi funziona solo con la pagina visibile. done arriva sempre, anche se la foto non riesce.
     */
    fun snapshot(id: String, view: WebView? = awake[id], done: (() -> Unit)? = null) {
        val v = view
        if (v == null || !v.isAttachedToWindow || !v.isShown || v.width <= 0 || v.height <= 0 || !canCapture()) { done?.invoke(); return }
        try {
            val scale = .34f
            val bmp = Bitmap.createBitmap((v.width * scale).toInt().coerceAtLeast(1), (v.height * scale).toInt().coerceAtLeast(1), Bitmap.Config.ARGB_8888)
            val at = IntArray(2)
            v.getLocationInWindow(at)
            val rect = Rect(at[0], at[1], at[0] + v.width, at[1] + v.height)
            PixelCopy.request(activity.window, rect, bmp, { result ->
                if (result == PixelCopy.SUCCESS) thumbs[id] = bmp
                done?.invoke()
            }, Handler(Looper.getMainLooper()))
        } catch (_: Throwable) { done?.invoke() }
    }

    fun applySettings() {
        for (v in awake.values) configure(v)
    }

    fun pauseAll() { awake.values.forEach { it.onPause() } }
    fun resumeAll() { awake.values.forEach { it.onResume() } }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configure(v: WebView) {
        v.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            setSupportMultipleWindows(true)
            javaScriptCanOpenWindowsAutomatically = false
            loadWithOverviewMode = true
            useWideViewPort = true
            builtInZoomControls = true
            displayZoomControls = false
            mediaPlaybackRequiresUserGesture = true
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            allowFileAccess = false
            allowContentAccess = false
            userAgentString = UrlRules.userAgent(defaultUa, state.settings.desktopSite)
        }
    }

    private val defaultUa: String by lazy { WebSettings.getDefaultUserAgent(activity) }

    @SuppressLint("ClickableViewAccessibility")
    private fun create(tab: Tab): WebView {
        // I siti con un tema chiaro e uno scuro seguono la modalità di VARCO.
        val v = WebView(ContextThemeWrapper(activity, if (state.settings.mode == "chiaro") R.style.Theme_Varco_Light else R.style.Theme_Varco))
        // Beta 0.55: in incognito un profilo a parte (cookie, cache, archivio dei siti), prima di ogni altra cosa.
        val incognito = state.isIncognito(tab.workspace)
        if (incognito) Incognito.attach(v)
        configure(v)
        v.setBackgroundColor(0xFFFFFFFF.toInt())
        (if (incognito) Incognito.cookies() else CookieManager.getInstance()).setAcceptThirdPartyCookies(v, true)
        v.addJavascriptInterface(PwBridge(tab, v), "VarcoPw")
        v.setOnScrollChangeListener { _, _, y, _, before -> listener.onPageScroll(tab, y, before) }
        v.setOnLongClickListener { awake[tab.id] === v && listener.onLongPress(tab, v) }
        v.setFindListener { active, count, done -> if (done) listener.onFound(tab, active, count) }
        // Il sito della pagina aperta: le richieste lo leggono da un altro thread.
        val pageHost = AtomicReference(hostOf(tab.url))
        v.webViewClient = object : WebViewClient() {
            /** Beta 0.52: le richieste verso i domini di annunci e tracker, da altri siti, non partono. */
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                if (request.isForMainFrame) return null
                val ads = ads ?: return null
                val host = request.url.host ?: return null
                if (!ads.blocks(host, pageHost.get())) return null
                blocked.merge(tab.id, 1, Int::plus)
                return WebResourceResponse("text/plain", "utf-8", 403, "Blocked", emptyMap(), ByteArrayInputStream(ByteArray(0)))
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (!request.isForMainFrame || tab.url == UrlRules.HOME) return
                val why = error.description?.toString().orEmpty()
                if (why.contains("ERR_ABORTED")) return
                problem(request.url.toString(), when {
                    why.contains("DISCONNECTED") || why.contains("NETWORK_CHANGED") -> Problem.OFFLINE
                    why.contains("CERT") || error.errorCode == ERROR_FAILED_SSL_HANDSHAKE -> Problem.CERTIFICATE
                    error.errorCode == ERROR_HOST_LOOKUP -> Problem.HOST
                    error.errorCode == ERROR_TIMEOUT || error.errorCode == ERROR_CONNECT -> Problem.TIMEOUT
                    else -> Problem.OTHER
                })
            }

            /** Certificato non valido: la pagina non si apre (come prima), ma ora VARCO dice perché. */
            override fun onReceivedSslError(view: WebView, handler: SslErrorHandler, error: SslError) {
                handler.cancel()
                if (error.url == started || error.url == tab.url) problem(error.url, Problem.CERTIFICATE)
            }

            private var started = ""
            private fun problem(url: String, p: Problem) {
                errors[tab.id] = PageError(p, url)
                listener.onPageProblem(tab)
            }

            /**
             * Il processo della pagina è finito: senza questa risposta Android chiuderebbe tutto VARCO.
             * Se è un crash lo si dice; se il telefono aveva bisogno di memoria, la scheda dorme e si ricarica.
             */
            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                if (awake[tab.id] !== view) { view.destroyQuietly(); return true }
                awake.remove(tab.id)
                if (detail.didCrash() && tab.url != UrlRules.HOME) errors[tab.id] = PageError(Problem.CRASH, tab.url)
                view.destroyQuietly()
                listener.onPageProblem(tab)
                return true
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url.toString()
                if (UrlRules.isWebUrl(url) || url.startsWith("about:") || url.startsWith("data:") || url.startsWith("blob:")) return false
                openExternal(url, view)
                return true
            }

            override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
                started = url
                pageHost.set(hostOf(url))
                blocked.remove(tab.id)
                // Alla Home la pagina di prima resta dietro: non deve riprendersi la scheda da sola.
                if (tab.url == UrlRules.HOME || url.startsWith("chrome-error:")) return
                // Subito dopo un errore Android può annunciare la pagina d'errore con lo stesso indirizzo: non lo cancella.
                errors[tab.id]?.let { if (it.url != url || android.os.SystemClock.uptimeMillis() - it.at > 500) { errors.remove(tab.id); listener.onPageProblem(tab) } }
                tab.url = url.takeIf { UrlRules.isWebUrl(it) } ?: tab.url
                listener.onPageChanged(tab)
            }

            override fun onPageCommitVisible(view: WebView, url: String) {
                if (SyncRules.originOf(url).isNotEmpty()) view.evaluateJavascript(passwordScript, null)
            }

            override fun onPageFinished(view: WebView, url: String) {
                if (SyncRules.originOf(url).isNotEmpty()) view.evaluateJavascript(passwordScript, null)
                if (tab.url == UrlRules.HOME || errors[tab.id] != null) return
                tab.title = view.title?.takeIf { it.isNotBlank() && it != url } ?: tab.title
                listener.onPageChanged(tab)
                restore.remove(tab.id)?.let { (scroll, time) -> view.evaluateJavascript(LinkRules.restoreScript(scroll, time), null) }
                view.postDelayed({ if (awake[tab.id] === view && tab.url != UrlRules.HOME) snapshot(tab.id, view) }, 600)
            }

            override fun doUpdateVisitedHistory(view: WebView, url: String, isReload: Boolean) {
                if (UrlRules.isWebUrl(url) && tab.url != UrlRules.HOME) {
                    pageHost.set(hostOf(url))
                    tab.url = url
                    if (!isReload) listener.onVisited(tab, url)
                    listener.onPageChanged(tab)
                }
            }
        }
        v.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView, newProgress: Int) {
                progress[tab.id] = newProgress
                listener.onProgress(tab, newProgress)
            }

            override fun onReceivedTitle(view: WebView, title: String?) {
                if (!title.isNullOrBlank() && tab.url != UrlRules.HOME && errors[tab.id] == null) { tab.title = title; listener.onPageChanged(tab) }
            }

            override fun onReceivedIcon(view: WebView, icon: Bitmap?) {
                if (icon != null && view.url != null) siteIcons.put(view.url!!, icon)
            }

            override fun onCreateWindow(view: WebView, isDialog: Boolean, isUserGesture: Boolean, resultMsg: Message): Boolean {
                // Popup senza un tocco dell'utente: bloccato, come fa il PC.
                if (!isUserGesture) return false
                listener.onOpenTab(null, tab, resultMsg)
                return true
            }

            /** Beta 0.52: fotocamera e microfono (il resto, come i contenuti protetti, resta negato come prima). */
            override fun onPermissionRequest(request: PermissionRequest) {
                val kinds = request.resources.mapNotNull {
                    when (it) {
                        PermissionRequest.RESOURCE_VIDEO_CAPTURE -> "camera"
                        PermissionRequest.RESOURCE_AUDIO_CAPTURE -> "mic"
                        else -> null
                    }
                }.distinct()
                val origin = request.origin?.let { o -> SyncRules.originOf(o.toString()) }.orEmpty()
                if (kinds.isEmpty() || origin.isEmpty() || awake[tab.id] !== v) return request.deny()
                var answered = false
                listener.onSitePermission(tab, origin, kinds, { allowed ->
                    if (answered) return@onSitePermission
                    answered = true
                    val res = allowed.map { if (it == "camera") PermissionRequest.RESOURCE_VIDEO_CAPTURE else PermissionRequest.RESOURCE_AUDIO_CAPTURE }
                    try { if (res.isEmpty()) request.deny() else request.grant(res.toTypedArray()) } catch (_: Exception) { }
                }) { cancel -> cancels[request] = cancel }
            }

            private val cancels = HashMap<PermissionRequest, Runnable>()
            override fun onPermissionRequestCanceled(request: PermissionRequest) { cancels.remove(request)?.run() }

            override fun onGeolocationPermissionsShowPrompt(origin: String, callback: GeolocationPermissions.Callback) {
                val o = SyncRules.originOf(origin)
                if (o.isEmpty() || awake[tab.id] !== v) return callback.invoke(origin, false, false)
                var answered = false
                listener.onSitePermission(tab, o, listOf("location"), { allowed ->
                    if (!answered) { answered = true; callback.invoke(origin, allowed.isNotEmpty(), false) }
                }) { cancel -> geoCancel = cancel }
            }

            private var geoCancel: Runnable? = null
            override fun onGeolocationPermissionsHidePrompt() { geoCancel?.run(); geoCancel = null }

            override fun onShowCustomView(view: View, callback: CustomViewCallback) = listener.onFullscreen(view, callback)
            override fun onHideCustomView() = listener.onFullscreen(null, null)

            override fun onShowFileChooser(webView: WebView, filePathCallback: ValueCallback<Array<Uri>>, fileChooserParams: FileChooserParams) =
                listener.onFileChooser(filePathCallback, fileChooserParams)
        }
        v.setDownloadListener { url, userAgent, contentDisposition, mimeType, _ -> download(url, userAgent, contentDisposition, mimeType, incognito = state.isIncognito(tab.workspace)) }
        return v
    }

    /** Le WebView nate da window.open / target=_blank: Android ce ne chiede una nuova da collegare. */
    fun adopt(tab: Tab, transport: Message) {
        val view = create(tab)
        awake[tab.id] = view
        (transport.obj as WebView.WebViewTransport).webView = view
        transport.sendToTarget()
    }

    /** true se il download è partito. */
    fun download(url: String, userAgent: String = defaultUa, disposition: String? = null, mime: String? = null, quiet: Boolean = false, incognito: Boolean = false): Boolean {
        if (!UrlRules.isWebUrl(url)) {
            listener.onNotice("Questo file non si può scaricare")
            return false
        }
        return try {
            val name = URLUtil.guessFileName(url, disposition, mime)
            val req = DownloadManager.Request(Uri.parse(url))
                .setMimeType(mime)
                .addRequestHeader("User-Agent", userAgent)
                .setTitle(name)
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name)
            (if (incognito) Incognito.cookies() else CookieManager.getInstance()).getCookie(url)?.let { req.addRequestHeader("Cookie", it) }
            val id = (activity.getSystemService(Activity.DOWNLOAD_SERVICE) as DownloadManager).enqueue(req)
            listener.onDownload(id, name, quiet)
            true
        } catch (e: Exception) {
            listener.onNotice("Download non riuscito")
            false
        }
    }

    private fun hostOf(url: String?): String = try { android.net.Uri.parse(url ?: "").host.orEmpty() } catch (_: Exception) { "" }

    private companion object { const val CLOSED_KEPT = 5 }

    /** tel:, mailto:, intent:, market:… li apre l'app giusta. Se c'è un indirizzo di riserva, la pagina va lì. */
    private fun openExternal(url: String, view: WebView) {
        try {
            if (url.startsWith("intent:")) {
                val intent = Intent.parseUri(url, Intent.URI_INTENT_SCHEME)
                intent.addCategory(Intent.CATEGORY_BROWSABLE)
                intent.component = null
                intent.selector = null
                try {
                    activity.startActivity(intent)
                } catch (_: ActivityNotFoundException) {
                    intent.getStringExtra("browser_fallback_url")?.takeIf(UrlRules::isWebUrl)?.let(view::loadUrl)
                }
                return
            }
            if (url.startsWith("javascript:") || url.startsWith("file:") || url.startsWith("content:")) return
            activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE))
        } catch (_: Exception) {
            listener.onNotice("Nessuna app può aprire questo link")
        }
    }
}
