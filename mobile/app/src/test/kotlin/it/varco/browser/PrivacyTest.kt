package it.varco.browser

import org.junit.Assert.*
import org.junit.Test

/** Beta 0.55: password dei workspace e incognito (solo regole, senza WebView). */
class PrivacyTest {
    @Test fun passwordSoloImpronta() {
        val h = LockRules.hash("gatto rosso", rounds = 2000)
        assertTrue(LockRules.valid(h)); assertFalse(h.contains("gatto"))
        assertTrue(LockRules.check("gatto rosso", h))
        assertFalse(LockRules.check("gatto Rosso", h)); assertFalse(LockRules.check("", h))
        // Sale diverso a ogni volta: due impronte della stessa password non si somigliano.
        assertNotEquals(h, LockRules.hash("gatto rosso", rounds = 2000))
        assertFalse(LockRules.check("x", "rovinata")); assertFalse(LockRules.valid("p1\$abc\$x\$y"))
    }

    @Test fun regoleDellaPassword() {
        assertEquals("Almeno 4 caratteri", LockRules.problem("abc", "abc"))
        assertEquals("Le due password non sono uguali", LockRules.problem("abcd", "abce"))
        assertNull(LockRules.problem("abcd", "abcd"))
        assertEquals(0L, LockRules.waitAfter(4)); assertEquals(30_000L, LockRules.waitAfter(5)); assertEquals(60_000L, LockRules.waitAfter(6))
        assertEquals(300_000L, LockRules.waitAfter(40))
    }

    private fun fresh() = BrowserState().apply { ensureValid(1) }

    @Test fun incognitoVaEViene() {
        val s = fresh()
        val home = s.activeWorkspace
        val a = s.openIncognito("https://a.example", 2)
        assertTrue(s.isIncognito()); assertEquals(BrowserState.INCOGNITO, a.workspace); assertEquals(home, s.normalWorkspace())
        s.openIncognito("https://b.example", 3)
        assertEquals(2, s.tabsOf(BrowserState.INCOGNITO).size)
        // Un workspace nuovo nasce prima dell'incognito, che resta in fondo.
        s.addWorkspace("Viaggi"); assertTrue(s.workspaces.last().incognito)
        s.closeTab(a.id, 4); assertTrue(s.isIncognito())
        s.closeTab(s.tabsOf(BrowserState.INCOGNITO).single().id, 5)
        assertFalse(s.isIncognito()); assertNull(s.workspace(BrowserState.INCOGNITO)); assertEquals(home, s.activeWorkspace)
    }

    @Test fun schedeVisibiliFuori() {
        val s = fresh()
        val lav = s.addWorkspace("Lavoro"); lav.lock = LockRules.hash("1234", rounds = 2000)
        s.addTab("https://segreto.example", lav.id, select = false)
        s.openIncognito("https://inc.example")
        s.activeWorkspace = s.workspaces.first().id
        val shown = s.visibleTabs().map { it.url }
        assertFalse("https://segreto.example" in shown); assertFalse("https://inc.example" in shown)
        s.unlocked += lav.id
        assertTrue("https://segreto.example" in s.visibleTabs().map { it.url })
        assertTrue(s.isPrivate(lav.id)); assertTrue(s.isPrivate(BrowserState.INCOGNITO)); assertFalse(s.isPrivate(s.workspaces.first().id))
    }

    @Test fun siRichiudeESeneEsce() {
        val s = fresh()
        val free = s.activeWorkspace
        val lav = s.addWorkspace("Lavoro"); lav.lock = LockRules.hash("1234", rounds = 2000)
        s.unlocked += lav.id; s.activeWorkspace = lav.id
        assertTrue(s.relockAll()); assertEquals(free, s.activeWorkspace); assertTrue(s.isLocked(lav.id))
        // L'ultimo libero non si può chiudere.
        assertFalse(s.canLock(free)); assertTrue(s.canLock(lav.id))
        // Eliminando un workspace chiuso non si finisce dentro un altro chiuso.
        val altro = s.addWorkspace("Altro"); altro.lock = LockRules.hash("5678", rounds = 2000)
        s.unlocked += lav.id; s.activeWorkspace = lav.id
        s.deleteWorkspace(lav.id); assertEquals(free, s.activeWorkspace)
    }
}
