package it.varco.browser

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import java.io.File

/**
 * Beta 0.51: le icone dei siti visitati, per Home, schede e preferiti. Stanno nella cache dell'app:
 * se Android la svuota tornano le lettere, e le icone ricompaiono alla visita dopo.
 */
class Icons(ctx: Context) {
    private val dir = File(ctx.cacheDir, "icons")
    private val memory = HashMap<String, Bitmap?>()

    private fun file(host: String) = File(dir, host.replace(Regex("[^a-z0-9.-]"), "_").take(80) + ".png")

    fun of(url: String): Bitmap? {
        val host = UrlRules.displayHost(url).lowercase()
        if (host.isEmpty()) return null
        return memory.getOrPut(host) { file(host).takeIf { it.exists() }?.let { BitmapFactory.decodeFile(it.path) } }
    }

    fun put(url: String, icon: Bitmap) {
        val host = UrlRules.displayHost(url).lowercase()
        if (host.isEmpty()) return
        // Le pagine ne mandano più d'una: tengo la più grande, ma non oltre 96 pixel.
        val old = memory[host]
        if (old != null && old.width >= icon.width.coerceAtMost(96)) return
        val small = if (icon.width > 96) Bitmap.createScaledBitmap(icon, 96, 96 * icon.height / icon.width.coerceAtLeast(1), true) else icon
        memory[host] = small
        try {
            dir.mkdirs()
            file(host).outputStream().use { small.compress(Bitmap.CompressFormat.PNG, 100, it) }
        } catch (_: Exception) { }
    }
}
