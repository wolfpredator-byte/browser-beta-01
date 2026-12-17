package it.varco.browser

import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

/**
 * Beta 0.52: le regole del navigare, senza Android (testate in BrowseTest): cronologia, schede chiuse,
 * blocco annunci per dominio, permessi dei siti.
 */

/** Una pagina visitata. url + time la identificano. */
data class Visit(val url: String, val title: String, val time: Long)

/** Una scheda chiusa, da riaprire. Tiene l'id: se la sua cronologia è ancora in memoria, torna anche quella. */
data class ClosedTab(val id: String, val url: String, val title: String, val workspace: String, val time: Long)

object HistoryRules {
    const val MAX = 3000
    const val MAX_CLOSED = 25

    /** In cima la visita nuova. Ricaricare la stessa pagina non crea doppioni. */
    fun add(list: MutableList<Visit>, url: String, title: String, now: Long) {
        if (!UrlRules.isWebUrl(url)) return
        val first = list.firstOrNull()
        if (first != null && first.url == url) list[0] = first.copy(title = title.ifBlank { first.title }, time = now)
        else list.add(0, Visit(url, title.take(300), now))
        while (list.size > MAX) list.removeAt(list.size - 1)
    }

    /** Il titolo arriva dopo l'indirizzo: va sulla visita più recente di quella pagina. */
    fun setTitle(list: MutableList<Visit>, url: String, title: String) {
        if (title.isBlank()) return
        val i = list.indexOfFirst { it.url == url }
        if (i in 0..4) list[i] = list[i].copy(title = title.take(300))
    }

    /** Tutte le parole, in titolo o indirizzo. */
    fun search(list: List<Visit>, query: String, limit: Int = 300): List<Visit> {
        val words = query.lowercase().split(Regex("\\s+")).filter { it.isNotEmpty() }
        val out = mutableListOf<Visit>()
        for (v in list) {
            val text = (v.title + " " + v.url).lowercase()
            if (words.all { text.contains(it) }) out += v
            if (out.size >= limit) break
        }
        return out
    }

    /** Per i suggerimenti: una volta sola per indirizzo, prima i siti che cominciano con ciò che scrivi. */
    fun suggest(list: List<Visit>, query: String, limit: Int = 3): List<Visit> {
        val q = query.trim().lowercase()
        if (q.isEmpty()) return list.distinctBy { it.url }.take(limit)
        val seen = HashSet<String>()
        val found = search(list, q, 200).filter { seen.add(it.url) }
        return found.sortedByDescending { UrlRules.displayHost(it.url).lowercase().startsWith(q) }.take(limit)
    }

    fun removeVisit(list: MutableList<Visit>, v: Visit) { list.removeAll { it.url == v.url && it.time == v.time } }

    /** Tutto il sito, sottodomini compresi (youtube.com toglie anche m.youtube.com). */
    fun removeSite(list: MutableList<Visit>, host: String) {
        val h = host.lowercase().removePrefix("www.")
        list.removeAll { val x = UrlRules.displayHost(it.url).lowercase(); x == h || x.endsWith(".$h") }
    }

    fun removeSince(list: MutableList<Visit>, from: Long) { list.removeAll { it.time >= from } }

    private val italian = Locale.ITALIAN

    /** «Oggi», «Ieri», poi «lunedì 14 dicembre» (con l'anno se non è questo). */
    fun dayLabel(time: Long, now: Long, zone: ZoneId = ZoneId.systemDefault()): String {
        val day = Instant.ofEpochMilli(time).atZone(zone).toLocalDate()
        val today = Instant.ofEpochMilli(now).atZone(zone).toLocalDate()
        return when (day) {
            today -> "Oggi"
            today.minusDays(1) -> "Ieri"
            else -> day.format(DateTimeFormatter.ofPattern(if (day.year == today.year) "EEEE d MMMM" else "EEEE d MMMM yyyy", italian)).replaceFirstChar { it.titlecase(italian) }
        }
    }

    fun startOfDay(now: Long, zone: ZoneId = ZoneId.systemDefault()): Long =
        Instant.ofEpochMilli(now).atZone(zone).toLocalDate().atStartOfDay(zone).toInstant().toEpochMilli()

    /** Le schede chiuse: la più recente in cima. Le Home vuote non si ricordano. */
    fun pushClosed(list: MutableList<ClosedTab>, tab: Tab, now: Long) {
        if (!UrlRules.isWebUrl(tab.url)) return
        list.removeAll { it.id == tab.id }
        list.add(0, ClosedTab(tab.id, tab.url, tab.title, tab.workspace, now))
        while (list.size > MAX_CLOSED) list.removeAt(list.size - 1)
    }
}

/**
 * Beta 0.52: blocco di annunci e tracker sul telefono. Usa le stesse liste del PC (EasyList, EasyPrivacy, Peter Lowe)
 * ma solo le regole per dominio («||dominio^»): ferma le richieste verso quei domini quando arrivano da un altro sito.
 * Meno completo del PC (niente regole sugli indirizzi né filtri dentro la pagina), ma non rompe i siti.
 */
object AdRules {
    private val DOMAIN_RULE = Regex("^(@@)?\\|\\|([a-z0-9.-]+)\\^(\\\$(?:third-party|3p|all|important|document|doc)(?:,(?:third-party|3p|important))*)?$")
    private val HOST = Regex("^[a-z0-9-]+(\\.[a-z0-9-]+)+$")
    /** Le liste che si scaricano: nome sul CDN di Ghostery (lo stesso del PC). */
    val LISTS = listOf("plowe-0", "easylist", "easyprivacy")
    const val CDN = "https://cdn.ghostery.com/adblocker/resources/"
    const val EVERY_MS = 7L * 24 * 60 * 60 * 1000

    class Lists(val block: Set<String>, val allow: Set<String>)

    /** Le regole per dominio di una lista. Le eccezioni (@@) vincono sui blocchi. */
    fun parse(text: String, block: MutableSet<String> = HashSet(), allow: MutableSet<String> = HashSet()): Lists {
        for (raw in text.lineSequence()) {
            val line = raw.trim()
            if (!line.startsWith("||") && !line.startsWith("@@||")) continue
            val m = DOMAIN_RULE.find(line.lowercase()) ?: continue
            val host = m.groupValues[2].trim('.')
            if (!HOST.matches(host)) continue
            if (m.groupValues[1].isNotEmpty()) allow += host else block += host
        }
        return Lists(block, allow)
    }

    /** Indirizzo dell'ultima versione di una lista, dal metadata.json del CDN. */
    fun latestUrl(name: String, metadata: org.json.JSONObject): String? {
        val revs = metadata.optJSONArray("revisions") ?: return null
        val rev = revs.optString(revs.length() - 1)
        if (!Regex("^[a-f0-9]{64}$").matches(rev) || !Regex("^[a-z0-9-]+$").matches(name)) return null
        return "$CDN$name/$rev/list.txt"
    }

    /** Il dominio o uno dei suoi «genitori» è nell'insieme (ads.example.com → example.com). */
    fun matches(host: String, set: Set<String>): Boolean {
        var h = host
        while (true) {
            if (h in set) return true
            val dot = h.indexOf('.')
            if (dot < 0 || h.indexOf('.', dot + 1) < 0) return false
            h = h.substring(dot + 1)
        }
    }

    private val SECOND_LEVEL = setOf("co", "com", "net", "org", "gov", "ac", "edu", "ne", "or")

    /** Il sito di un dominio, a occhio: gli ultimi due pezzi (tre per co.uk, com.au…). */
    fun siteOf(host: String): String {
        val parts = host.lowercase().trim('.').removePrefix("www.").split('.')
        if (parts.size <= 2) return parts.joinToString(".")
        val keep = if (parts.last().length == 2 && parts[parts.size - 2] in SECOND_LEVEL) 3 else 2
        return parts.takeLast(keep).joinToString(".")
    }

    /** Si blocca solo ciò che arriva da un altro sito: la pagina che hai aperto non si tocca mai. */
    fun shouldBlock(requestHost: String, pageHost: String, lists: Lists): Boolean {
        val h = requestHost.lowercase()
        if (h.isEmpty() || pageHost.isEmpty() || siteOf(h) == siteOf(pageHost)) return false
        if (matches(h, lists.allow)) return false
        return matches(h, lists.block)
    }

    /** Il file salvato: una riga per dominio, «+» blocca e «-» lascia passare. */
    fun serialize(lists: Lists): String = buildString {
        lists.block.forEach { append('+').append(it).append('\n') }
        lists.allow.forEach { append('-').append(it).append('\n') }
    }

    fun deserialize(text: String): Lists {
        val block = HashSet<String>(); val allow = HashSet<String>()
        for (line in text.lineSequence()) when {
            line.startsWith("+") -> block += line.substring(1)
            line.startsWith("-") -> allow += line.substring(1)
        }
        return Lists(block, allow)
    }
}

/** Beta 0.52: microfono, fotocamera e posizione, con una domanda per sito. La risposta si ricorda per sito. */
object PermRules {
    val KINDS = listOf("camera", "mic", "location")
    private val LABELS = mapOf("camera" to "la fotocamera", "mic" to "il microfono", "location" to "la posizione")
    private val NAMES = mapOf("camera" to "Fotocamera", "mic" to "Microfono", "location" to "Posizione")

    fun label(kind: String) = LABELS[kind] ?: kind
    fun name(kind: String) = NAMES[kind] ?: kind

    /** «la fotocamera e il microfono». */
    fun sentence(kinds: List<String>): String = when (kinds.size) {
        0 -> ""
        1 -> label(kinds[0])
        else -> kinds.dropLast(1).joinToString(", ") { label(it) } + " e " + label(kinds.last())
    }

    /** true / false se il sito ha già una risposta per tutti, null se c'è da chiedere. */
    fun decided(perms: Map<String, Map<String, Boolean>>, origin: String, kinds: List<String>): Boolean? {
        val site = perms[origin] ?: return null
        val answers = kinds.map { site[it] ?: return null }
        return answers.all { it }
    }

    fun remember(perms: MutableMap<String, MutableMap<String, Boolean>>, origin: String, kinds: List<String>, allow: Boolean) {
        if (origin.isEmpty()) return
        val site = perms.getOrPut(origin) { mutableMapOf() }
        kinds.forEach { site[it] = allow }
    }

    fun forget(perms: MutableMap<String, MutableMap<String, Boolean>>, origin: String, kind: String) {
        perms[origin]?.remove(kind)
        if (perms[origin].isNullOrEmpty()) perms.remove(origin)
    }
}
