package it.varco.browser

import android.os.Handler
import android.os.Looper
import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

/**
 * Beta 0.51: avviso di aggiornamento. Legge le release pubbliche di VARCO su GitHub e cerca l'APK più nuovo.
 * Non installa da sé: scarica il file in Download e l'installazione la confermi tu toccando la notifica di Android.
 */
object UpdateRules {
    const val FEED = "https://api.github.com/repos/wolfpredator-byte/browser-beta-01/releases?per_page=20"
    private const val DOWNLOADS = "https://github.com/wolfpredator-byte/browser-beta-01/releases/download/"
    const val EVERY_MS = 24L * 60 * 60 * 1000

    data class Found(val version: String, val url: String)

    fun parse(text: String): List<Int>? = Regex("^v?(\\d+)\\.(\\d+)(?:\\.(\\d+))?$").find(text.trim())?.groupValues?.drop(1)?.map { it.toIntOrNull() ?: 0 }

    fun isNewer(candidate: String, current: String): Boolean {
        val a = parse(candidate) ?: return false
        val b = parse(current) ?: return false
        for (i in 0..2) if (a[i] != b[i]) return a[i] > b[i]
        return false
    }

    /** L'APK con la versione più alta. Molte release sono solo per il PC: quelle senza APK si saltano. */
    fun newest(releases: JSONArray): Found? {
        var best: Found? = null
        for (i in 0 until releases.length()) {
            val r = releases.optJSONObject(i) ?: continue
            if (r.optBoolean("draft") || r.optBoolean("prerelease")) continue
            val assets = r.optJSONArray("assets") ?: continue
            for (j in 0 until assets.length()) {
                val a = assets.optJSONObject(j) ?: continue
                val version = Regex("^VARCO-Android-(\\d+\\.\\d+(?:\\.\\d+)?)\\.apk$").find(a.optString("name"))?.groupValues?.get(1) ?: continue
                val url = a.optString("browser_download_url")
                if (url.startsWith(DOWNLOADS) && (best == null || isNewer(version, best.version))) best = Found(version, url)
            }
        }
        return best
    }

    /** done(trovata, riuscito) arriva sul thread principale. */
    fun check(done: (Found?, Boolean) -> Unit) {
        val main = Handler(Looper.getMainLooper())
        thread {
            var found: Found? = null
            var ok = false
            try {
                val c = URL(FEED).openConnection() as HttpURLConnection
                try {
                    c.connectTimeout = 8000
                    c.readTimeout = 10000
                    c.setRequestProperty("Accept", "application/vnd.github+json")
                    c.setRequestProperty("User-Agent", "VARCO-Android")
                    if (c.responseCode == 200) {
                        found = newest(JSONArray(c.inputStream.bufferedReader().use { it.readText() }))
                        ok = true
                    }
                } finally { c.disconnect() }
            } catch (_: Exception) { }
            main.post { done(found, ok) }
        }
    }
}
