package it.varco.browser

import android.app.Activity
import android.content.ClipData
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.Bundle
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import android.util.Base64
import android.view.Gravity
import android.view.View
import android.view.WindowInsets
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FilterInputStream
import java.io.InputStream
import java.util.Locale

/**
 * Beta 0.56: regole del visualizzatore di file, le stesse di lib/viewer-rules.cjs del PC (una prova le confronta).
 * Il visualizzatore è la stessa pagina del PC (viewer/ copiata nell'APK): così il telefono apre gli stessi file.
 */
object ViewerRules {
    val KINDS: Map<String, List<String>> = linkedMapOf(
        "markdown" to listOf("md", "markdown", "mdx"),
        "csv" to listOf("csv", "tsv"),
        "json" to listOf("json", "jsonc", "geojson", "webmanifest"),
        "image" to listOf("png", "jpg", "jpeg", "gif", "webp", "bmp", "ico", "avif", "apng", "svg"),
        "video" to listOf("mp4", "webm", "mov", "m4v", "mkv", "ogv"),
        "audio" to listOf("mp3", "wav", "ogg", "oga", "flac", "m4a", "aac", "opus"),
        "pdf" to listOf("pdf"),
        "docx" to listOf("docx"),
        "sheet" to listOf("xlsx", "xlsm", "xls", "ods"),
        "pptx" to listOf("pptx"),
        "model" to listOf("glb", "gltf", "obj", "fbx", "stl", "ply", "3mf", "dae"),
        "zip" to listOf("zip", "jar", "apk", "nupkg", "vsix", "unitypackage_zip"),
        "font" to listOf("ttf", "otf", "woff", "woff2"),
        "code" to listOf("js", "mjs", "cjs", "jsx", "ts", "tsx", "py", "pyw", "cs", "csproj", "sln", "java", "kt", "kts", "c", "h", "cpp", "cc", "hpp", "rs", "go", "rb", "php",
            "lua", "swift", "dart", "scala", "sql", "sh", "bash", "ps1", "psm1", "bat", "cmd", "html", "htm", "xml", "xaml", "css", "scss", "sass", "less",
            "vue", "svelte", "yaml", "yml", "toml", "ini", "cfg", "conf", "env", "gradle", "shader", "hlsl", "glsl", "compute", "uss", "uxml", "asmdef",
            "gd", "r", "m", "pl", "vb", "fs", "dockerfile", "makefile", "cmake", "graphql", "gql", "proto", "prisma"),
        "text" to listOf("txt", "log", "text", "rtf_txt", "gitignore", "gitattributes", "editorconfig", "license", "readme", "lock", "srt", "vtt", "nfo", "diff", "patch"),
    )
    private val EXT_KIND = KINDS.flatMap { (k, exts) -> exts.map { it to k } }.toMap()

    /** Dal tipo che dice Android, quando il nome non ha estensione (capita con i file condivisi da altre app). */
    private val MIME_KIND = listOf("application/pdf" to "pdf", "image/" to "image", "video/" to "video", "audio/" to "audio", "text/markdown" to "markdown",
        "text/csv" to "csv", "application/json" to "json", "model/" to "model", "application/zip" to "zip", "text/" to "text",
        "application/vnd.openxmlformats-officedocument.wordprocessingml" to "docx", "application/vnd.openxmlformats-officedocument.spreadsheetml" to "sheet",
        "application/vnd.ms-excel" to "sheet", "application/vnd.openxmlformats-officedocument.presentationml" to "pptx", "font/" to "font")

    fun extOf(name: String): String {
        val base = name.substringAfterLast('/').substringAfterLast('\\').lowercase(Locale.ROOT)
        val dot = base.lastIndexOf('.')
        return if (dot > 0 && dot < base.length - 1) base.substring(dot + 1) else base.removePrefix(".")
    }

    fun kindOf(name: String, mime: String? = null): String =
        EXT_KIND[extOf(name)] ?: mime?.let { m -> MIME_KIND.firstOrNull { m.startsWith(it.first) }?.second } ?: "binary"

    private val MIME = mapOf("png" to "image/png", "jpg" to "image/jpeg", "jpeg" to "image/jpeg", "gif" to "image/gif", "webp" to "image/webp", "bmp" to "image/bmp",
        "ico" to "image/x-icon", "avif" to "image/avif", "apng" to "image/apng", "svg" to "image/svg+xml", "mp4" to "video/mp4", "m4v" to "video/mp4", "webm" to "video/webm",
        "mov" to "video/quicktime", "mkv" to "video/x-matroska", "ogv" to "video/ogg", "mp3" to "audio/mpeg", "wav" to "audio/wav", "ogg" to "audio/ogg", "oga" to "audio/ogg",
        "flac" to "audio/flac", "m4a" to "audio/mp4", "aac" to "audio/aac", "opus" to "audio/opus", "pdf" to "application/pdf", "json" to "application/json",
        "ttf" to "font/ttf", "otf" to "font/otf", "woff" to "font/woff", "woff2" to "font/woff2", "glb" to "model/gltf-binary", "gltf" to "model/gltf+json", "stl" to "model/stl")

    /** Content-Type con cui la pagina riceve i byte: le pagine HTML si mostrano come codice, mai eseguite. */
    fun contentTypeOf(name: String): String = MIME[extOf(name)]
        ?: if (kindOf(name) in setOf("code", "text", "markdown", "csv")) "text/plain; charset=utf-8" else "application/octet-stream"

    /** Content-Type dei file della pagina stessa (viewer.html, viewer.js, librerie). */
    fun assetType(path: String): String = when (extOf(path)) {
        "html" -> "text/html"; "js", "mjs" -> "text/javascript"; "css" -> "text/css"; "json" -> "application/json"
        "svg" -> "image/svg+xml"; "png" -> "image/png"; else -> "application/octet-stream"
    }

    /** Intestazione Range ("bytes=100-199", "bytes=100-", "bytes=-500") come sul PC. null = file intero; INVALID = fuori misura. */
    val INVALID = -1L to -1L
    fun parseRange(header: String?, size: Long): Pair<Long, Long>? {
        if (header.isNullOrBlank()) return null
        val m = Regex("^bytes=(\\d*)-(\\d*)$").find(header.trim()) ?: return INVALID
        val (a, b) = m.destructured
        if (a.isEmpty() && b.isEmpty()) return INVALID
        val start: Long
        val end: Long
        if (a.isEmpty()) { start = maxOf(0, size - b.toLong()); end = size - 1 }
        else { start = a.toLong(); end = if (b.isEmpty()) size - 1 else minOf(b.toLong(), size - 1) }
        if (start > end || start >= size) return INVALID
        return start to end
    }

    /** Le dimensioni di un PDF a una certa larghezza in pixel, senza superare un limite di memoria. */
    fun pageSize(pageW: Int, pageH: Int, width: Int): Pair<Int, Int> {
        val w = width.coerceIn(200, 2400)
        val h = (w.toLong() * pageH / maxOf(1, pageW)).toInt().coerceIn(1, 6000)
        return w to h
    }
}

/** Un file aperto nel visualizzatore. */
class ViewerFile(val id: String, val uri: Uri, val name: String, val mime: String?, val size: Long, val modified: Long)

/**
 * Beta 0.56: il visualizzatore di file. Una barra di VARCO (nome, «Apri con…», Condividi) sopra la stessa pagina che
 * usa il PC, servita da dentro l'app: nessun file lascia il telefono. I PDF li disegna Android, pagina per pagina.
 */
class ViewerActivity : Activity() {
    private val ui = Ui(this)
    private lateinit var web: WebView
    private var file: ViewerFile? = null
    private var pdf: PdfRenderer? = null
    private var pdfFd: ParcelFileDescriptor? = null
    private var pdfCopy: File? = null
    private fun dp(v: Int) = ui.dp(v)

    companion object {
        const val HOST = "appassets.androidplatform.net"
        private const val BASE = "https://$HOST/viewer/"

        /** Apre un file nel visualizzatore. name e mime, se li sai già (dal DownloadManager), evitano una domanda ad Android. */
        fun open(ctx: Context, uri: Uri, mime: String? = null, name: String? = null) {
            val i = Intent(ctx, ViewerActivity::class.java).setDataAndType(uri, mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            name?.let { i.putExtra("name", it) }
            if (ctx !is Activity) i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            ctx.startActivity(i)
        }

        /** Nome, dimensione e data di un file (content:// o file://). */
        fun describe(ctx: Context, uri: Uri, mime: String?, name: String?): ViewerFile? = try {
            var n = name.orEmpty()
            var size = -1L
            var modified = 0L
            if (uri.scheme == "file") {
                val f = File(uri.path!!)
                if (!f.isFile) null
                else ViewerFile(Integer.toHexString(uri.hashCode()), uri, n.ifBlank { f.name }, mime, f.length(), f.lastModified())
            } else {
                ctx.contentResolver.query(uri, null, null, null, null)?.use { c ->
                    if (c.moveToFirst()) {
                        c.getColumnIndex(OpenableColumns.DISPLAY_NAME).takeIf { it >= 0 && n.isBlank() }?.let { n = c.getString(it).orEmpty() }
                        c.getColumnIndex(OpenableColumns.SIZE).takeIf { it >= 0 && !c.isNull(it) }?.let { size = c.getLong(it) }
                        c.getColumnIndex("last_modified").takeIf { it >= 0 && !c.isNull(it) }?.let { modified = c.getLong(it) }
                        if (modified == 0L) c.getColumnIndex("date_modified").takeIf { it >= 0 && !c.isNull(it) }?.let { modified = c.getLong(it) * 1000 }
                    }
                }
                n = n.substringAfterLast('/').substringAfterLast('\\').ifBlank { uri.lastPathSegment?.substringAfterLast('/') ?: "file" }
                val type = mime?.takeIf { it != "*/*" } ?: ctx.contentResolver.getType(uri)
                if (size < 0) size = ctx.contentResolver.openFileDescriptor(uri, "r")?.use { it.statSize } ?: -1
                ViewerFile(Integer.toHexString(uri.hashCode()), uri, n, type, size, modified)
            }
        } catch (_: Exception) { null }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Shared.init(this, Shared.Parked)
        val s = Shared.state.settings
        // La pagina è scura come sul PC: la barra resta scura anche col tema chiaro, per non spezzare lo schermo in due.
        ui.use(Themes.byId(s.theme), if (s.mode == "oled") "oled" else "scuro")
        window.statusBarColor = Color.TRANSPARENT
        val uri = intent?.data
        file = uri?.let { describe(this, it, intent.type, intent.getStringExtra("name")) }
        build()
        val f = file
        if (f == null) { web.loadDataWithBaseURL(BASE, "<body style='background:#0b0b16;color:#ff9aa5;font:15px sans-serif;padding:20px'>Non riesco a leggere questo file.</body>", "text/html", "utf-8", null); return }
        web.loadUrl(BASE + "viewer.html?p=" + Uri.encode(f.id))
    }

    private fun build() {
        val c = ui.c
        val f = file
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(c.ground) }
        val title = ui.line(f?.name ?: "File", 16f, c.text, bold = true)
        val sub = ui.line(listOfNotNull(DownloadInfo.size(f?.size ?: -1).takeIf { it.isNotEmpty() }, kindLabel(f)).joinToString(" · "), 12.5f, c.muted)
        val texts = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; addView(title); addView(sub) }
        val bar = ui.row(
            ui.iconButton(R.drawable.ic_back, "Indietro") { finish() },
            texts.also { it.layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f) },
            ui.iconButton(R.drawable.ic_share, "Condividi") { share() },
            ui.iconButton(R.drawable.ic_external, "Apri con un’altra app") { openWith() },
        ).apply { setPadding(dp(4), 0, dp(4), 0); minimumHeight = dp(56); setBackgroundColor(c.ground) }
        web = WebView(this)
        configure(web)
        root.addView(bar, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))
        root.addView(web, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
        root.setOnApplyWindowInsetsListener { v, insets ->
            val i = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
            v.setPadding(i.left, i.top, i.right, i.bottom)
            bar.setBackgroundColor(c.ground)
            insets
        }
        setContentView(root)
    }

    private fun kindLabel(f: ViewerFile?): String? = when (f?.let { ViewerRules.kindOf(it.name, it.mime) }) {
        "pdf" -> "PDF"; "image" -> "Immagine"; "video" -> "Video"; "audio" -> "Audio"; "markdown" -> "Markdown"; "csv" -> "Tabella"
        "json" -> "JSON"; "docx" -> "Word"; "sheet" -> "Foglio di calcolo"; "pptx" -> "Presentazione"; "model" -> "Modello 3D"; "zip" -> "Archivio"
        "font" -> "Font"; "code" -> "Codice"; "text" -> "Testo"; null -> null; else -> ViewerRules.extOf(f.name).uppercase(Locale.ROOT).takeIf { it.length in 1..5 }
    }

    @Suppress("SetJavaScriptEnabled")
    private fun configure(v: WebView) {
        v.setBackgroundColor(0xFF0B0B16.toInt())
        with(v.settings) {
            javaScriptEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            domStorageEnabled = false
            mediaPlaybackRequiresUserGesture = true
            setSupportZoom(true)
            builtInZoomControls = true
            displayZoomControls = false
            useWideViewPort = true
            loadWithOverviewMode = false
        }
        v.addJavascriptInterface(Bridge(), "varcoViewer")
        v.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                if (request.url.host == HOST) serve(request) else null

            /** La pagina non va da nessun'altra parte: i link di un Markdown si aprono in VARCO. */
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url
                if (url.host == HOST) return false
                if (url.scheme == "http" || url.scheme == "https")
                    startActivity(Intent(Intent.ACTION_VIEW, url).setClass(this@ViewerActivity, MainActivity::class.java))
                return true
            }
        }
    }

    // ------------------------------------------------------------------ i file per la pagina

    private fun text(code: Int, body: String) = WebResourceResponse("text/plain", "utf-8", code, if (code == 200) "OK" else "Errore", mapOf("Cache-Control" to "no-store"), ByteArrayInputStream(body.toByteArray()))

    internal fun serve(request: WebResourceRequest): WebResourceResponse {
        val path = request.url.path.orEmpty()
        if (!path.startsWith("/viewer/")) return text(404, "")
        val rel = path.removePrefix("/viewer/")
        val f = file
        return try {
            when {
                rel == "info" -> {
                    if (f == null || request.url.getQueryParameter("p") != f.id) return text(404, "File non trovato.")
                    WebResourceResponse("application/json", "utf-8", ByteArrayInputStream(info(f).toString().toByteArray()))
                }
                rel.startsWith("fs/") -> {
                    val parts = rel.removePrefix("fs/").split('/')
                    if (f == null || parts.size != 2 || parts[0] != f.id || Uri.decode(parts[1]) != f.name) return text(404, "Il visualizzatore apre solo il file scelto.")
                    if (request.method == "HEAD") return WebResourceResponse(ViewerRules.contentTypeOf(f.name), null, 200, "OK", mapOf(), ByteArrayInputStream(ByteArray(0)))
                    bytes(f, request.requestHeaders.entries.firstOrNull { it.key.equals("range", true) }?.value)
                }
                rel == "pdf" -> {
                    if (f == null || request.url.getQueryParameter("p") != f.id) return text(404, "")
                    val page = request.url.getQueryParameter("page")?.toIntOrNull() ?: 0
                    val w = request.url.getQueryParameter("w")?.toIntOrNull() ?: 1080
                    WebResourceResponse("image/png", null, ByteArrayInputStream(renderPage(page, w)))
                }
                rel.contains("..") -> text(403, "")
                else -> WebResourceResponse(ViewerRules.assetType(rel), "utf-8", 200, "OK", mapOf("Cache-Control" to "no-cache"), assets.open("viewer/$rel"))
            }
        } catch (e: Exception) { text(404, e.message ?: "") }
    }

    private fun info(f: ViewerFile): JSONObject = JSONObject().apply {
        put("path", f.id); put("name", f.name); put("dir", ""); put("size", f.size); put("modified", if (f.modified > 0) f.modified else System.currentTimeMillis())
        put("ext", ViewerRules.extOf(f.name)); put("kind", ViewerRules.kindOf(f.name, f.mime)); put("url", BASE + "fs/" + f.id + "/" + Uri.encode(f.name))
        if (ViewerRules.kindOf(f.name, f.mime) == "pdf") {
            val r = openPdf()
            put("pages", r.pageCount)
            val sizes = JSONArray()
            for (i in 0 until minOf(r.pageCount, 2000)) r.openPage(i).use { p -> sizes.put(JSONArray().put(p.width).put(p.height)) }
            put("sizes", sizes)
        }
    }

    private fun input(f: ViewerFile): InputStream =
        if (f.uri.scheme == "file") File(f.uri.path!!).inputStream() else contentResolver.openInputStream(f.uri) ?: throw IllegalStateException("File non leggibile")

    /** I byte del file, anche a pezzi (Range): serve per spostarsi in un video. */
    private fun bytes(f: ViewerFile, rangeHeader: String?): WebResourceResponse {
        val type = ViewerRules.contentTypeOf(f.name)
        val size = f.size
        val headers = mutableMapOf("Accept-Ranges" to "bytes", "Cache-Control" to "no-store", "X-Content-Type-Options" to "nosniff")
        val range = if (size > 0) ViewerRules.parseRange(rangeHeader, size) else null
        if (range == ViewerRules.INVALID) return WebResourceResponse(type, null, 416, "Range Not Satisfiable", headers + ("Content-Range" to "bytes */$size"), ByteArrayInputStream(ByteArray(0)))
        if (range == null) {
            if (size >= 0) headers["Content-Length"] = size.toString()
            return WebResourceResponse(type, null, 200, "OK", headers, input(f))
        }
        val (start, end) = range
        val stream = input(f)
        var skipped = 0L
        while (skipped < start) { val n = stream.skip(start - skipped); if (n <= 0) break; skipped += n }
        headers["Content-Range"] = "bytes $start-$end/$size"
        headers["Content-Length"] = (end - start + 1).toString()
        return WebResourceResponse(type, null, 206, "Partial Content", headers, Limited(stream, end - start + 1))
    }

    private class Limited(input: InputStream, private var left: Long) : FilterInputStream(input) {
        override fun read(): Int = if (left <= 0) -1 else super.read().also { if (it >= 0) left-- }
        override fun read(b: ByteArray, off: Int, len: Int): Int {
            if (left <= 0) return -1
            val n = super.read(b, off, minOf(len.toLong(), left).toInt())
            if (n > 0) left -= n
            return n
        }
    }

    // ------------------------------------------------------------------ PDF

    /** PdfRenderer vuole un file in cui spostarsi: se Android dà solo un flusso, lo copio nella cache (e lo cancello alla chiusura). */
    @Synchronized private fun openPdf(): PdfRenderer {
        pdf?.let { return it }
        val f = file ?: throw IllegalStateException("Nessun file")
        var fd = if (f.uri.scheme == "file") ParcelFileDescriptor.open(File(f.uri.path!!), ParcelFileDescriptor.MODE_READ_ONLY)
            else try { contentResolver.openFileDescriptor(f.uri, "r") } catch (_: Exception) { null }
        if (fd == null || fd.statSize < 0) {
            fd?.close()
            val copy = File(cacheDir, "viewer-${System.nanoTime()}.pdf")
            input(f).use { i -> copy.outputStream().use { i.copyTo(it) } }
            pdfCopy = copy
            fd = ParcelFileDescriptor.open(copy, ParcelFileDescriptor.MODE_READ_ONLY)
        }
        pdfFd = fd
        return PdfRenderer(fd!!).also { pdf = it }
    }

    @Synchronized private fun renderPage(index: Int, width: Int): ByteArray {
        val r = openPdf()
        r.openPage(index.coerceIn(0, r.pageCount - 1)).use { page ->
            val (w, h) = ViewerRules.pageSize(page.width, page.height, width)
            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            bmp.eraseColor(Color.WHITE)
            page.render(bmp, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
            val out = ByteArrayOutputStream()
            bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
            bmp.recycle()
            return out.toByteArray()
        }
    }

    // ------------------------------------------------------------------ barra

    private fun share() {
        val f = file ?: return
        val i = Intent(Intent.ACTION_SEND).setType(f.mime ?: "*/*").putExtra(Intent.EXTRA_STREAM, f.uri)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        i.clipData = ClipData.newRawUri(f.name, f.uri)
        try { startActivity(Intent.createChooser(i, f.name)) } catch (_: Exception) { toast("Nessuna app per condividerlo") }
    }

    /** «Apri con…»: le altre app che sanno aprire il file, senza VARCO nell'elenco. */
    internal fun openWith() {
        val f = file ?: return
        val view = Intent(Intent.ACTION_VIEW).setDataAndType(f.uri, f.mime ?: "*/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        val chooser = Intent.createChooser(view, "Apri con").putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS, arrayOf(ComponentName(this, ViewerActivity::class.java)))
        try { startActivity(chooser) } catch (_: Exception) { toast("Nessuna altra app apre questo file") }
    }

    private fun toast(s: String) = Toast.makeText(this, s, Toast.LENGTH_SHORT).show()

    /** Il ponte che la pagina chiama al posto di Electron. */
    inner class Bridge {
        @JavascriptInterface fun host() = "android"
        @JavascriptInterface fun openExternal(@Suppress("UNUSED_PARAMETER") path: String) { runOnUiThread { openWith() } }
        /** La foto del visore 3D: un PNG in Download/VARCO. */
        @JavascriptInterface fun saveImage(dataUrl: String, name: String) {
            val data = try { Base64.decode(dataUrl.substringAfter("base64,"), Base64.DEFAULT) } catch (_: Exception) { return }
            val safe = name.substringAfterLast('/').substringAfterLast('\\').ifBlank { "modello.png" }
            runOnUiThread {
                val uri = Files.createDownload(this@ViewerActivity, safe, "image/png") ?: return@runOnUiThread toast("Non riesco a salvare la foto")
                val ok = try {
                    (if (uri.scheme == "file") File(uri.path!!).outputStream() else contentResolver.openOutputStream(uri))?.use { it.write(data) } != null
                } catch (_: Exception) { false }
                Files.finishDownload(this@ViewerActivity, uri, ok)
                toast(if (ok) "Foto salvata in Download/VARCO" else "Non riesco a salvare la foto")
            }
        }
    }

    override fun onDestroy() {
        try { pdf?.close() } catch (_: Exception) { }
        try { pdfFd?.close() } catch (_: Exception) { }
        pdfCopy?.delete()
        if (::web.isInitialized) web.destroy()
        super.onDestroy()
    }
}
