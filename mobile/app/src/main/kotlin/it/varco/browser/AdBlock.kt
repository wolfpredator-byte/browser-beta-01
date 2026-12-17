package it.varco.browser

import android.content.Context
import android.net.ConnectivityManager
import android.os.Handler
import android.os.Looper
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

/**
 * Beta 0.52: blocco di annunci e tracker (regole in AdRules). Le liste si scaricano dallo stesso posto del PC
 * una volta a settimana, solo su una rete non a consumo (o quando tocchi «Aggiorna adesso»), e restano in
 * noBackupFilesDir: fuori dal backup di Google. Le pagine le leggono da un altro thread: qui tutto è @Volatile.
 */
class AdBlock(private val ctx: Context) {
    @Volatile private var lists = AdRules.Lists(emptySet(), emptySet())
    @Volatile var enabled = true
    /** I siti dove l'hai spento. */
    @Volatile var offSites: Set<String> = emptySet()
    @Volatile var updatedAt = 0L
        private set
    var updating = false
        private set
    private val file = File(ctx.noBackupFilesDir, "adblock.txt")
    private val main = Handler(Looper.getMainLooper())

    val domains: Int get() = lists.block.size
    val ready: Boolean get() = lists.block.isNotEmpty()

    fun load(done: () -> Unit = {}) = thread {
        try {
            if (file.exists()) {
                lists = AdRules.deserialize(file.readText())
                updatedAt = file.lastModified()
            }
        } catch (_: Exception) { }
        main.post(done)
    }

    fun activeOn(pageHost: String) = enabled && AdRules.siteOf(pageHost) !in offSites

    /** Da qualunque thread. */
    fun blocks(requestHost: String, pageHost: String): Boolean =
        enabled && ready && AdRules.siteOf(pageHost) !in offSites && AdRules.shouldBlock(requestHost, pageHost, lists)

    /** Da solo: liste mancanti o vecchie di una settimana, e rete che non si paga a consumo. */
    fun shouldUpdate(now: Long = System.currentTimeMillis()): Boolean {
        if (!enabled || updating || now - updatedAt < AdRules.EVERY_MS) return false
        val cm = ctx.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        return cm.activeNetwork != null && !cm.isActiveNetworkMetered
    }

    /** done(riuscito) sul thread principale. Le liste nuove si usano solo se sono arrivate tutte e sembrano giuste. */
    fun update(done: (Boolean) -> Unit) {
        if (updating) return
        updating = true
        thread {
            var ok = false
            try {
                val block = HashSet<String>(120_000)
                val allow = HashSet<String>()
                for (name in AdRules.LISTS) {
                    val meta = JSONObject(fetch(AdRules.CDN + name + "/metadata.json"))
                    val url = AdRules.latestUrl(name, meta) ?: throw IllegalStateException("lista $name")
                    AdRules.parse(fetch(url), block, allow)
                }
                if (block.size > 1000) {
                    val fresh = AdRules.Lists(block, allow)
                    val tmp = File(file.parentFile, file.name + ".tmp")
                    tmp.writeText(AdRules.serialize(fresh))
                    if (!tmp.renameTo(file)) { file.delete(); tmp.renameTo(file) }
                    lists = fresh
                    updatedAt = System.currentTimeMillis()
                    ok = true
                }
            } catch (_: Exception) { }
            main.post { updating = false; done(ok) }
        }
    }

    private fun fetch(url: String): String {
        if (!url.startsWith(AdRules.CDN)) throw IllegalArgumentException(url)
        val c = URL(url).openConnection() as HttpURLConnection
        try {
            c.connectTimeout = 10000
            c.readTimeout = 30000
            c.setRequestProperty("User-Agent", "VARCO-Android")
            if (c.responseCode != 200) throw IllegalStateException("HTTP ${c.responseCode}")
            return c.inputStream.bufferedReader().use { it.readText() }
        } finally { c.disconnect() }
    }
}
