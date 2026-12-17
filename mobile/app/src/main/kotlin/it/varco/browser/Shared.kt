package it.varco.browser

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.os.Environment
import android.provider.MediaStore
import android.provider.OpenableColumns
import java.io.File
import java.io.InputStream

/**
 * Beta 0.53: stato, password e collegamento sono uno solo per tutta l'app. Così «Manda al PC» dal Condividi
 * (ShareActivity) usa la stessa coda e lo stesso PC di VARCO aperto, senza due collegamenti che si pestano i piedi.
 * Chi è in primo piano si mette come ascoltatore del collegamento (link.listener).
 */
object Shared {
    private var app: Context? = null
    private lateinit var store: Store
    lateinit var state: BrowserState
        private set
    lateinit var vault: Vault
        private set
    lateinit var link: Link
        private set

    /** Una volta per processo (e di nuovo se cambia l'applicazione, come nelle prove). */
    fun init(ctx: Context, listener: Link.Listener) {
        val a = ctx.applicationContext
        if (app !== a) {
            app = a
            store = Store(a)
            state = store.load()
            vault = Vault(a).apply { load() }
            link = Link(state, vault, listener)
        }
    }

    fun save() { try { store.save(state) } catch (_: Exception) { } }

    /** File che il PC ha offerto, ancora da scaricare (valgono finché VARCO resta aperto sul PC). */
    val offers = mutableListOf<Link.FileOffer>()

    /**
     * Quando nessuna finestra di VARCO è aperta, ciò che arriva dal PC aspetta qui: MainActivity lo prende in onResume.
     * Il resto (esiti, sincronizzazione) lo rivede da sé al prossimo controllo.
     */
    object Parked : Link.Listener {
        val tabs = mutableListOf<Link.Incoming>()
        val texts = mutableListOf<String>()
        val files = mutableListOf<Link.FileOffer>()
        override fun onLinkChanged() { save() }
        override fun onIncoming(tabs: List<Link.Incoming>) { this.tabs += tabs; save() }
        override fun onSendResult(tab: OutTab, result: Link.SendResult) { save() }
        override fun onUnpaired(reason: String) { save() }
        override fun onSynced(bookmarks: Boolean, passwords: Boolean) { save() }
        override fun onIncomingText(texts: List<String>) { this.texts += texts }
        override fun onFileOffers(offers: List<Link.FileOffer>) { files += offers }
        fun clear() { tabs.clear(); texts.clear(); files.clear() }
    }

    /** Solo per le prove: la prossima init rilegge tutto dal disco, come dopo un riavvio del telefono. */
    fun forget() { app = null; offers.clear(); Parked.clear() }
}

/** Beta 0.53: un file scelto sul telefono, da mandare al PC. */
class PhoneFile(val uri: Uri, val name: String, val mime: String, val size: Long)

object Files {
    /** Nome, tipo e dimensione di un file condiviso. Se la dimensione non si sa, il file si copia nella cache per misurarlo. */
    fun describe(ctx: Context, uri: Uri): PhoneFile? = try {
        var name = ""
        var size = -1L
        ctx.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use { c ->
            if (c.moveToFirst()) {
                c.getColumnIndex(OpenableColumns.DISPLAY_NAME).takeIf { it >= 0 }?.let { name = c.getString(it).orEmpty() }
                c.getColumnIndex(OpenableColumns.SIZE).takeIf { it >= 0 && !c.isNull(it) }?.let { size = c.getLong(it) }
            }
        }
        val mime = ctx.contentResolver.getType(uri) ?: "application/octet-stream"
        name = name.substringAfterLast('/').substringAfterLast('\\')
        if (name.isBlank()) name = uri.lastPathSegment?.substringAfterLast('/')?.takeIf { it.isNotBlank() } ?: "file"
        if (size < 0) {
            val tmp = File(ctx.cacheDir, "share-${System.nanoTime()}")
            ctx.contentResolver.openInputStream(uri)?.use { input -> tmp.outputStream().use { input.copyTo(it) } }
            PhoneFile(Uri.fromFile(tmp), name, mime, tmp.length())
        } else PhoneFile(uri, name, mime, size)
    } catch (_: Exception) { null }

    fun open(ctx: Context, f: PhoneFile): InputStream =
        if (f.uri.scheme == "file") File(f.uri.path!!).inputStream() else ctx.contentResolver.openInputStream(f.uri) ?: throw IllegalStateException("file non leggibile")

    /** Un file dal PC finisce in Download/VARCO: senza permessi, con MediaStore. Restituisce dove aprirlo e come scriverci. */
    fun createDownload(ctx: Context, name: String, mime: String?): Uri? {
        testDir?.let { dir -> dir.mkdirs(); return Uri.fromFile(File(dir, name)) }
        val values = ContentValues().apply {
            put(MediaStore.Downloads.DISPLAY_NAME, name)
            put(MediaStore.Downloads.MIME_TYPE, mime ?: android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(name.substringAfterLast('.', "").lowercase()) ?: "application/octet-stream")
            put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/VARCO")
            put(MediaStore.Downloads.IS_PENDING, 1)
        }
        return try { ctx.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) } catch (_: Exception) { null }
    }

    /** Solo per le prove (Robolectric non ha MediaStore): i file dal PC finiscono qui. */
    internal var testDir: File? = null

    fun finishDownload(ctx: Context, uri: Uri, ok: Boolean) {
        if (uri.scheme == "file") { if (!ok) File(uri.path!!).delete(); return }
        try {
            if (ok) ctx.contentResolver.update(uri, ContentValues().apply { put(MediaStore.Downloads.IS_PENDING, 0) }, null, null)
            else ctx.contentResolver.delete(uri, null, null)
        } catch (_: Exception) { }
    }

    fun totalSize(files: List<PhoneFile>) = files.sumOf { it.size }
}
