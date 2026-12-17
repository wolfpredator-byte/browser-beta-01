package it.varco.browser

import android.app.DownloadManager
import java.util.Locale

/** Beta 0.52: un download avviato da VARCO, letto dal DownloadManager di Android (che lo porta avanti anche ad app chiusa). */
class DownloadInfo(val id: Long, val title: String, val url: String, val status: Int, val total: Long, val got: Long) {
    val done get() = status == DownloadManager.STATUS_SUCCESSFUL
    val failed get() = status == DownloadManager.STATUS_FAILED
    val running get() = status == DownloadManager.STATUS_RUNNING || status == DownloadManager.STATUS_PENDING || status == DownloadManager.STATUS_PAUSED

    fun sub(): String {
        val host = UrlRules.displayHost(url)
        return when (status) {
            DownloadManager.STATUS_SUCCESSFUL -> listOf(host, size(total)).filter { it.isNotEmpty() }.joinToString(" · ")
            DownloadManager.STATUS_FAILED -> "Non riuscito"
            DownloadManager.STATUS_PAUSED -> "In pausa: riparte quando c’è rete"
            DownloadManager.STATUS_PENDING -> "In attesa"
            else -> when {
                total > 0 -> "${(got * 100 / total).coerceIn(0, 100)}% · ${size(got).ifEmpty { "0 kB" }} di ${size(total)}"
                got > 0 -> "In corso · ${size(got)}"
                else -> "In corso"
            }
        }
    }

    companion object {
        fun size(bytes: Long): String = when {
            bytes <= 0 -> ""
            bytes < 1024 * 1024 -> "${maxOf(1, bytes / 1024)} kB"
            bytes < 1024L * 1024 * 1024 -> String.format(Locale.ITALIAN, "%.1f MB", bytes / 1048576.0)
            else -> String.format(Locale.ITALIAN, "%.2f GB", bytes / 1073741824.0)
        }

        /** Nell'ordine di ids (il più recente in cima). Quelli che Android non ha più non ci sono. */
        fun query(dm: DownloadManager, ids: List<Long>): List<DownloadInfo> {
            if (ids.isEmpty()) return emptyList()
            val found = HashMap<Long, DownloadInfo>()
            try {
                dm.query(DownloadManager.Query().setFilterById(*ids.toLongArray()))?.use { c ->
                    val iId = c.getColumnIndex(DownloadManager.COLUMN_ID)
                    val iTitle = c.getColumnIndex(DownloadManager.COLUMN_TITLE)
                    val iUri = c.getColumnIndex(DownloadManager.COLUMN_URI)
                    val iStatus = c.getColumnIndex(DownloadManager.COLUMN_STATUS)
                    val iTotal = c.getColumnIndex(DownloadManager.COLUMN_TOTAL_SIZE_BYTES)
                    val iGot = c.getColumnIndex(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)
                    while (c.moveToNext()) {
                        val id = c.getLong(iId)
                        found[id] = DownloadInfo(id, c.getString(iTitle).orEmpty().ifBlank { "File" }, c.getString(iUri).orEmpty(), c.getInt(iStatus), c.getLong(iTotal), c.getLong(iGot))
                    }
                }
            } catch (_: Exception) { }
            return ids.mapNotNull { found[it] }
        }
    }
}
