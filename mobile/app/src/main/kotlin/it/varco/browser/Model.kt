package it.varco.browser

/**
 * Beta 0.30: schede e workspace del telefono. Solo dati e regole, niente WebView:
 * MainActivity li disegna e Store li salva.
 */
data class Workspace(val id: String, var name: String, var color: Int,
    /** Beta 0.55: password del workspace (LockRules.hash; vuota = libero) e se si apre anche con l'impronta. */
    var lock: String = "", var bio: Boolean = false) {
    val incognito get() = id == BrowserState.INCOGNITO
    val locked get() = lock.isNotEmpty()
}

data class Tab(
    val id: String,
    var workspace: String,
    var url: String = UrlRules.HOME,
    var title: String = "",
    /** Ultima volta che l'hai guardata: decide quali schede vanno a dormire. */
    var lastUsed: Long = 0,
)

class Settings(
    var theme: String = "varco",
    var searchEngine: String = "google",
    var desktopSite: Boolean = false,
    /** Beta 0.51: scuro | chiaro | oled, come sul PC. */
    var mode: String = "scuro",
    /** Beta 0.51: la barra in basso. una = indirizzo, schede, menu; pannello = un pulsante solo che apre tutto, come F1 sul PC. */
    var bar: String = "una",
    /** Beta 0.51: la barra si ritira mentre leggi. */
    var shrinkBar: Boolean = true,
    /** Beta 0.51: ultimo controllo degli aggiornamenti, e la versione nuova trovata (vuota = nessuna). */
    var updateChecked: Long = 0,
    var updateVersion: String = "",
    var updateUrl: String = "",
    /** La versione per cui l'avviso è già comparso: lo mostra una volta sola. */
    var updateTold: String = "",
    /** Beta 0.52: blocco di annunci e tracker. */
    var adblock: Boolean = true,
    /** Beta 0.53: tema e modalità seguono quelli del PC. */
    var followPc: Boolean = false,
    /** Beta 0.54: quando hai esportato le password per Bitwarden (0 = mai): solo dopo si possono cancellare tutte. */
    var pwExportedAt: Long = 0,
)

/**
 * Beta 0.31: il PC collegato. secret è il segreto del QR (base64url): da lì nasce la chiave di ogni messaggio.
 * workspaces = quelli del PC (nome, colore), aggiornati a ogni contatto; lastTarget = l'ultima destinazione scelta.
 */
class LinkConfig(
    val pcId: String,
    var pcName: String,
    var hosts: List<String>,
    var port: Int,
    val secret: String,
    val deviceId: String,
    var lastHost: String = "",
    var workspaces: List<Pair<String, Int?>> = emptyList(),
    var lastTarget: String = "tab",
    var lastContact: Long = 0,
    /** Beta 0.32: il server del relay (lo dice il PC; vuoto = solo rete di casa) e l'ultimo messaggio letto lì. */
    var relay: String = "",
    var relaySince: String = "",
    /** Beta 0.33: impronte degli elenchi del PC all'ultima sincronizzazione, e quale versione locale gli abbiamo mandato. */
    var syncBm: String = "",
    var syncPw: String = "",
    var sentBmRev: Int = -1,
    var sentPwRev: Int = -1,
    /** Beta 0.53: il tema del PC all'ultimo contatto, per «Uguale al PC». */
    var pcTheme: String = "",
    var pcMode: String = "",
)

/** Una scheda da mandare al PC. target: tab | window | ask | ws:<nome del workspace>. Resta in coda finché il PC non risponde. */
data class OutTab(val id: String, val url: String, val title: String, val scroll: Double, val time: Double, val target: String)

class BrowserState {
    var link: LinkConfig? = null
    val outbox = mutableListOf<OutTab>()
    /** Id delle schede arrivate dal PC: la stessa scheda può arrivare dalla rete di casa e dal relay. */
    val seenIncoming = mutableListOf<String>()
    /** Beta 0.33: preferiti, con le lapidi di quelli tolti (servono al PC). bmRev/pwRev crescono a ogni modifica fatta qui. */
    val bookmarks = mutableListOf<Bookmark>()
    var bmRev = 0
    var pwRev = 0
    val liveBookmarks: List<Bookmark> get() = bookmarks.filter { !it.del }
    fun isBookmarked(url: String) = bookmarks.any { it.url == url && !it.del }

    fun addBookmark(url: String, title: String, now: Long = System.currentTimeMillis()) {
        bookmarks.removeAll { it.url == url }
        bookmarks.add(0, Bookmark(url, title.take(300), now))
        bmRev++
    }

    fun removeBookmark(url: String, now: Long = System.currentTimeMillis()) {
        if (!isBookmarked(url)) return
        bookmarks.removeAll { it.url == url }
        bookmarks += Bookmark(url, "", now, del = true)
        bmRev++
    }

    /** Beta 0.51: cambia nome restando al suo posto; il PC lo riceve come una modifica nuova. */
    fun renameBookmark(url: String, title: String, now: Long = System.currentTimeMillis()) {
        val i = bookmarks.indexOfFirst { it.url == url && !it.del }
        if (i < 0 || title.isBlank()) return
        bookmarks[i] = bookmarks[i].copy(title = title.trim().take(300), at = now)
        bmRev++
    }

    /** I preferiti fusi col PC: i nuovi in cima, gli altri restano dove li avevi. */
    fun applyBookmarks(merged: List<Bookmark>) {
        val order = bookmarks.withIndex().associate { it.value.url to it.index }
        val (known, fresh) = merged.partition { it.url in order }
        bookmarks.clear()
        bookmarks += fresh.sortedByDescending { it.at } + known.sortedBy { order[it.url] }
    }
    /** Beta 0.52: pagine visitate (in history.json), schede chiuse, risposte dei siti, siti senza blocco annunci, download avviati. */
    val history = mutableListOf<Visit>()
    val closed = mutableListOf<ClosedTab>()
    val sitePerms = mutableMapOf<String, MutableMap<String, Boolean>>()
    val adOff = mutableSetOf<String>()
    val downloads = mutableListOf<Long>()

    /** Beta 0.52: riapre una scheda chiusa, dopo quella aperta, nel suo workspace se c'è ancora. */
    fun reopen(c: ClosedTab, now: Long = System.currentTimeMillis()): Tab {
        closed.removeAll { it.id == c.id }
        tabs.firstOrNull { it.id == c.id }?.let { select(it, now); return it }
        val ws = if (workspace(c.workspace) != null) c.workspace else activeWorkspace
        val tab = Tab(c.id, ws, c.url, c.title, now)
        val after = tabs.indexOfFirst { it.id == activeTab[ws] }
        if (after >= 0) tabs.add(after + 1, tab) else tabs += tab
        select(tab, now)
        return tab
    }
    val workspaces = mutableListOf<Workspace>()
    val tabs = mutableListOf<Tab>()
    var activeWorkspace = ""
    /** Beta 0.55: workspace con password aperti finché VARCO resta in primo piano. */
    val unlocked = mutableSetOf<String>()
    /** Beta 0.55: dove tornare chiudendo l'ultima scheda in incognito. */
    var beforeIncognito = ""

    fun isIncognito(ws: String = activeWorkspace) = ws == INCOGNITO
    /** Chiuso: ha una password e non l'hai ancora scritta da quando VARCO è in primo piano. */
    fun isLocked(ws: String) = workspace(ws)?.locked == true && ws !in unlocked
    /** Il workspace normale (non incognito) in cui sei, o da cui sei entrato in incognito. */
    fun normalWorkspace(): String = if (!isIncognito()) activeWorkspace
        else workspace(beforeIncognito)?.takeIf { !isLocked(it.id) }?.id ?: workspaces.firstOrNull { !it.incognito && !isLocked(it.id) }?.id ?: workspaces.first { !it.incognito }.id
    /** Beta 0.55: in incognito o in un workspace con password VARCO non ricorda pagine né schede chiuse. */
    fun isPrivate(ws: String) = isIncognito(ws) || workspace(ws)?.locked == true
    /** Le schede che si possono mostrare fuori dal loro workspace (ricerca, suggerimenti): mai quelle bloccate, l'incognito solo se ci sei. */
    fun visibleTabs() = tabs.filter { !isLocked(it.workspace) && (!isIncognito(it.workspace) || isIncognito()) }

    /** Beta 0.55: una scheda in incognito (e il workspace Incognito, se non c'è ancora). */
    fun openIncognito(url: String = UrlRules.HOME, now: Long = System.currentTimeMillis()): Tab {
        if (!isIncognito()) beforeIncognito = activeWorkspace
        if (workspace(INCOGNITO) == null) workspaces += Workspace(INCOGNITO, "Incognito", INCOGNITO_COLOR)
        val tab = Tab(newId("t"), INCOGNITO, url, lastUsed = now)
        tabs += tab
        select(tab, now)
        return tab
    }

    /** Beta 0.55: chiude tutto l'incognito e torna al workspace di prima. Restituisce le schede chiuse. */
    fun closeIncognito(): List<Tab> {
        val gone = tabs.filter { it.workspace == INCOGNITO }
        val back = normalWorkspace()
        tabs.removeAll { it.workspace == INCOGNITO }
        workspaces.removeAll { it.id == INCOGNITO }
        activeTab.remove(INCOGNITO)
        if (activeWorkspace == INCOGNITO) activeWorkspace = back
        ensureValid()
        return gone
    }
    /** La scheda aperta in ogni workspace, così tornandoci la ritrovi. */
    val activeTab = mutableMapOf<String, String>()
    val settings = Settings()
    private var seq = 0L

    fun newId(prefix: String): String = "$prefix${System.currentTimeMillis().toString(36)}${(seq++).toString(36)}"

    fun tabsOf(ws: String = activeWorkspace) = tabs.filter { it.workspace == ws }
    fun workspace(id: String = activeWorkspace) = workspaces.firstOrNull { it.id == id }
    fun current(): Tab? = tabs.firstOrNull { it.id == activeTab[activeWorkspace] && it.workspace == activeWorkspace }
        ?: tabsOf().maxByOrNull { it.lastUsed }

    /** Al primo avvio (o con dati rovinati): un workspace "Personale" con la Home. */
    fun ensureValid(now: Long = System.currentTimeMillis()) {
        if (workspaces.none { !it.incognito }) workspaces.add(0, Workspace(newId("w"), "Personale", Themes.WORKSPACE_COLORS[0]))
        // L'incognito c'è solo finché ha schede; sta sempre in fondo.
        if (tabs.none { it.workspace == INCOGNITO }) workspaces.removeAll { it.incognito }
        workspaces.firstOrNull { it.incognito }?.let { workspaces.remove(it); workspaces += it }
        tabs.removeAll { t -> workspaces.none { it.id == t.workspace } }
        if (workspace(activeWorkspace) == null) activeWorkspace = workspaces.first().id
        for (ws in workspaces) if (tabsOf(ws.id).isEmpty()) tabs += Tab(newId("t"), ws.id, lastUsed = now)
        for (ws in workspaces) if (tabs.none { it.id == activeTab[ws.id] && it.workspace == ws.id })
            activeTab[ws.id] = tabsOf(ws.id).maxBy { it.lastUsed }.id
    }

    fun select(tab: Tab, now: Long = System.currentTimeMillis()) {
        activeWorkspace = tab.workspace
        activeTab[tab.workspace] = tab.id
        tab.lastUsed = now
    }

    fun addTab(url: String = UrlRules.HOME, ws: String = activeWorkspace, select: Boolean = true, now: Long = System.currentTimeMillis()): Tab {
        val tab = Tab(newId("t"), ws, url, lastUsed = if (select) now else now - 1)
        // Subito dopo la scheda aperta, come sul PC.
        val after = tabs.indexOfFirst { it.id == activeTab[ws] }
        if (after >= 0) tabs.add(after + 1, tab) else tabs += tab
        if (select) select(tab, now)
        return tab
    }

    /**
     * Chiude una scheda e dice quale aprire al suo posto.
     * Come sul PC (0.12): chiudendo l'ultima del workspace non resti senza niente, torni alla Home.
     */
    fun closeTab(id: String, now: Long = System.currentTimeMillis()): Tab? {
        val tab = tabs.firstOrNull { it.id == id } ?: return null
        val siblings = tabsOf(tab.workspace)
        val index = siblings.indexOf(tab)
        // Beta 0.55: l'ultima in incognito chiude l'incognito e riporta dove eri.
        if (tab.workspace == INCOGNITO && siblings.size == 1) { closeIncognito(); return current() }
        tabs.remove(tab)
        if (siblings.size == 1) {
            val home = Tab(newId("t"), tab.workspace, lastUsed = now)
            tabs += home
            activeTab[tab.workspace] = home.id
            return home
        }
        if (activeTab[tab.workspace] == id) {
            val left = tabsOf(tab.workspace)
            // La vicina a destra, o quella a sinistra se era l'ultima.
            val next = left[index.coerceAtMost(left.size - 1)]
            activeTab[tab.workspace] = next.id
            next.lastUsed = now
        }
        return tabs.first { it.id == activeTab[tab.workspace] }
    }

    /** Beta 0.51: rimette una scheda chiusa dov'era (Annulla). La Home nata per non lasciare vuoto il workspace se ne va. */
    fun restoreTabs(closed: List<Pair<Int, Tab>>, placeholder: Tab?, active: String?) {
        for ((index, tab) in closed.sortedBy { it.first }) {
            if (tabs.any { it.id == tab.id }) continue
            if (workspace(tab.workspace) == null) tab.workspace = activeWorkspace
            tabs.add(index.coerceIn(0, tabs.size), tab)
        }
        if (placeholder != null && placeholder.url == UrlRules.HOME && closed.isNotEmpty()) tabs.removeAll { it.id == placeholder.id }
        tabs.firstOrNull { it.id == active }?.let { activeTab[it.workspace] = it.id }
        ensureValid()
    }

    /** Beta 0.51: chiude tutte le schede di un workspace, tranne keep. */
    fun closeAll(ws: String = activeWorkspace, keep: String? = null): List<Pair<Int, Tab>> {
        val closed = tabs.withIndex().filter { it.value.workspace == ws && it.value.id != keep }.map { it.index to it.value }
        tabs.removeAll { t -> closed.any { it.second.id == t.id } }
        if (keep != null) activeTab[ws] = keep
        ensureValid()
        return closed
    }

    fun addWorkspace(name: String): Workspace {
        val used = workspaces.map { it.color }.toSet()
        val color = Themes.WORKSPACE_COLORS.firstOrNull { it !in used } ?: Themes.WORKSPACE_COLORS[workspaces.size % Themes.WORKSPACE_COLORS.size]
        val ws = Workspace(newId("w"), name.trim().ifEmpty { "Workspace ${workspaces.size + 1}" }.take(30), color)
        val at = workspaces.indexOfFirst { it.incognito }
        if (at >= 0) workspaces.add(at, ws) else workspaces += ws
        ensureValid()
        return ws
    }

    /** Elimina un workspace con le sue schede. L'ultimo non si può eliminare. */
    fun deleteWorkspace(id: String): Boolean {
        if (id == INCOGNITO) { closeIncognito(); return true }
        if (workspaces.count { !it.incognito } <= 1 || workspace(id) == null) return false
        workspaces.removeAll { it.id == id }
        tabs.removeAll { it.workspace == id }
        activeTab.remove(id)
        unlocked.remove(id)
        if (activeWorkspace == id) activeWorkspace = workspaces.first { !it.incognito && !isLocked(it.id) }.id
        ensureValid()
        return true
    }

    fun moveTab(id: String, ws: String) {
        val tab = tabs.firstOrNull { it.id == id } ?: return
        if (workspace(ws) == null || tab.workspace == ws) return
        val from = tab.workspace
        if (tabsOf(from).size == 1) tabs += Tab(newId("t"), from)
        tab.workspace = ws
        if (activeTab[from] == id) activeTab[from] = tabsOf(from).maxBy { it.lastUsed }.id
        ensureValid()
    }

    /** Beta 0.55: si può mettere una password solo se resta almeno un workspace libero (VARCO deve pur aprirsi da qualche parte). */
    fun canLock(id: String) = workspaces.any { it.id != id && !it.incognito && !it.locked }

    /** All'avvio o tornando in primo piano: tutti i workspace con password si richiudono; se eri in uno, vai nel primo libero. */
    fun relockAll(): Boolean {
        unlocked.clear()
        if (!isLocked(activeWorkspace)) return false
        activeWorkspace = workspaces.firstOrNull { !it.incognito && !it.locked }?.id ?: return false
        return true
    }

    companion object {
        const val INCOGNITO = "incognito"
        val INCOGNITO_COLOR = 0xFF8A8F98.toInt()
        /** Quante pagine restano vive insieme. Le altre dormono: tengono indirizzo e cronologia, non memoria. */
        const val MAX_AWAKE = 4

        /** Le schede da far dormire: tutte tranne la aperta e le più recenti fino a MAX_AWAKE. */
        fun toSleep(awake: Collection<Tab>, activeId: String?, max: Int = MAX_AWAKE): List<Tab> {
            val keep = awake.sortedByDescending { if (it.id == activeId) Long.MAX_VALUE else it.lastUsed }.take(max).map { it.id }.toSet()
            return awake.filter { it.id !in keep }
        }
    }
}
