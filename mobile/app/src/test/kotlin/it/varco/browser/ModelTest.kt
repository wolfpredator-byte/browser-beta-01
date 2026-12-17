package it.varco.browser

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ModelTest {
    private fun state() = BrowserState().apply { ensureValid(now = 1) }

    @Test fun primoAvvio() {
        val s = state()
        assertEquals(1, s.workspaces.size)
        assertEquals("Personale", s.workspaces[0].name)
        assertEquals(UrlRules.HOME, s.current()?.url)
    }

    @Test fun schedaNuovaDopoQuellaAperta() {
        val s = state()
        val first = s.current()!!
        val b = s.addTab("https://b.it", now = 2)
        s.select(first, now = 3)
        val c = s.addTab("https://c.it", now = 4)
        assertEquals(listOf(first.id, c.id, b.id), s.tabsOf().map { it.id })
        assertEquals(c, s.current())
    }

    @Test fun chiudereSceglieLaVicina() {
        val s = state()
        val a = s.current()!!
        val b = s.addTab("https://b.it", now = 2)
        val c = s.addTab("https://c.it", now = 3)
        s.select(b, now = 4)
        assertEquals(c, s.closeTab(b.id, now = 5))
        assertEquals(a, s.closeTab(c.id, now = 6))
    }

    @Test fun ultimaSchedaTornaAllaHome() {
        val s = state()
        val only = s.current()!!
        only.url = "https://a.it"
        val next = s.closeTab(only.id, now = 2)!!
        assertEquals(UrlRules.HOME, next.url)
        assertEquals(1, s.tabsOf().size)
    }

    @Test fun workspace() {
        val s = state()
        val first = s.activeWorkspace
        val lavoro = s.addWorkspace("  Lavoro ")
        assertEquals("Lavoro", lavoro.name)
        assertEquals(1, s.tabsOf(lavoro.id).size)
        assertTrue(lavoro.color != s.workspaces[0].color)
        val t = s.addTab("https://x.it", ws = first, now = 9)
        s.moveTab(t.id, lavoro.id)
        assertEquals(2, s.tabsOf(lavoro.id).size)
        assertTrue(s.deleteWorkspace(lavoro.id))
        assertFalse(s.deleteWorkspace(first))
        assertEquals(first, s.activeWorkspace)
    }

    @Test fun schedeCheDormono() {
        val tabs = (1..6).map { Tab("t$it", "w", lastUsed = it.toLong()) }
        // La aperta (t1) resta sveglia anche se è la meno recente.
        val sleep = BrowserState.toSleep(tabs, "t1", max = 3).map { it.id }
        assertEquals(listOf("t2", "t3", "t4"), sleep)
        assertTrue(BrowserState.toSleep(tabs.take(2), "t1", max = 3).isEmpty())
    }

    // Beta 0.51: chiudere e tornare indietro

    @Test fun annullaRimetteLaSchedaDovEra() {
        val s = state()
        val a = s.current()!!
        val b = s.addTab("https://b.it", now = 2)
        val c = s.addTab("https://c.it", now = 3)
        s.select(b, now = 4)
        s.closeTab(b.id, now = 5)
        s.restoreTabs(listOf(1 to b), null, b.id)
        assertEquals(listOf(a, b, c), s.tabsOf())
        assertEquals(b, s.current())
    }

    @Test fun annullaSullUltimaTogliaLaHomeNata() {
        val s = state()
        val only = s.current()!!.apply { url = "https://a.it" }
        val home = s.closeTab(only.id, now = 2)!!
        s.restoreTabs(listOf(0 to only), home, only.id)
        assertEquals(listOf(only), s.tabsOf())
        assertEquals(only, s.current())
    }

    @Test fun chiudiTutteEAnnulla() {
        val s = state()
        val other = s.addWorkspace("Altro")
        val a = s.current()!!
        val b = s.addTab("https://b.it", now = 2)
        val before = s.tabs.toList()
        val closed = s.closeAll()
        assertEquals(listOf(a, b), closed.map { it.second })
        assertEquals(1, s.tabsOf().size)
        assertEquals(1, s.tabsOf(other.id).size)
        s.restoreTabs(closed, s.tabsOf().single(), b.id)
        assertEquals(before, s.tabs)
        assertEquals(b, s.current())
    }

    @Test fun chiudiLeAltre() {
        val s = state()
        val a = s.current()!!
        s.addTab("https://b.it", now = 2)
        assertEquals(1, s.closeAll(keep = a.id).size)
        assertEquals(listOf(a), s.tabsOf())
        assertEquals(a, s.current())
    }

    @Test fun annullaConWorkspaceEliminatoNelFrattempo() {
        val s = state()
        val ws = s.addWorkspace("Altro")
        val t = s.addTab("https://b.it", ws.id, now = 2)
        val at = s.tabs.indexOf(t)
        s.closeTab(t.id, now = 3)
        s.deleteWorkspace(ws.id)
        s.restoreTabs(listOf(at to t), null, t.id)
        assertEquals(s.activeWorkspace, t.workspace)
        assertTrue(t in s.tabs)
    }

    @Test fun rinominaPreferito() {
        val s = state()
        s.addBookmark("https://a.it", "A", now = 1)
        s.addBookmark("https://b.it", "B", now = 2)
        val rev = s.bmRev
        s.renameBookmark("https://a.it", " Nuovo ", now = 3)
        s.renameBookmark("https://b.it", "  ", now = 4)
        assertEquals(listOf("B", "Nuovo"), s.liveBookmarks.map { it.title })
        assertEquals(rev + 1, s.bmRev)
    }
}
