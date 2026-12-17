package it.varco.browser

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDateTime
import java.time.ZoneId

/** Beta 0.52: cronologia, schede chiuse, blocco annunci, permessi dei siti. */
class BrowseTest {
    private val zone = ZoneId.of("Europe/Rome")
    private fun at(d: Int, h: Int) = LocalDateTime.of(2026, 12, d, h, 0).atZone(zone).toInstant().toEpochMilli()

    // ------------------------------------------------------------------ cronologia

    @Test fun ricaricareNonFaDoppioni() {
        val h = mutableListOf<Visit>()
        HistoryRules.add(h, "https://a.it/", "A", 1)
        HistoryRules.add(h, "https://a.it/", "", 2)
        HistoryRules.add(h, "https://b.it/", "B", 3)
        assertEquals(listOf("https://b.it/", "https://a.it/"), h.map { it.url })
        assertEquals("A", h[1].title)
        assertEquals(2L, h[1].time)
    }

    @Test fun soloPagineWeb() {
        val h = mutableListOf<Visit>()
        HistoryRules.add(h, "about:blank", "", 1)
        HistoryRules.add(h, "javascript:alert(1)", "", 2)
        HistoryRules.add(h, UrlRules.HOME, "", 3)
        assertTrue(h.isEmpty())
    }

    @Test fun cronologiaHaUnLimite() {
        val h = mutableListOf<Visit>()
        for (i in 0 until HistoryRules.MAX + 10) HistoryRules.add(h, "https://a.it/$i", "", i.toLong())
        assertEquals(HistoryRules.MAX, h.size)
        assertEquals("https://a.it/${HistoryRules.MAX + 9}", h[0].url)
    }

    @Test fun ilTitoloArrivaDopo() {
        val h = mutableListOf(Visit("https://a.it/", "", 1))
        HistoryRules.setTitle(h, "https://a.it/", "Pagina A")
        assertEquals("Pagina A", h[0].title)
    }

    @Test fun cercaTutteLeParole() {
        val h = listOf(Visit("https://news.it/x", "Gatti e cani", 1), Visit("https://b.it/", "Solo gatti", 2))
        assertEquals(listOf("https://news.it/x"), HistoryRules.search(h, "cani GATTI").map { it.url })
        assertEquals(2, HistoryRules.search(h, "").size)
    }

    @Test fun suggerimentiSenzaDoppioniPrimaIlSito() {
        val h = listOf(Visit("https://x.it/youtube", "video", 3), Visit("https://youtube.com/", "YouTube", 2), Visit("https://youtube.com/", "YouTube", 1))
        assertEquals(listOf("https://youtube.com/", "https://x.it/youtube"), HistoryRules.suggest(h, "you").map { it.url })
        assertEquals(2, HistoryRules.suggest(h, "").size)
    }

    @Test fun togliereSitoEPeriodo() {
        val h = mutableListOf(Visit("https://m.youtube.com/a", "", 5), Visit("https://www.youtube.com/b", "", 4), Visit("https://notyoutube.com/", "", 3), Visit("https://c.it/", "", 1))
        HistoryRules.removeSite(h, "youtube.com")
        assertEquals(listOf("https://notyoutube.com/", "https://c.it/"), h.map { it.url })
        HistoryRules.removeSince(h, 2)
        assertEquals(listOf("https://c.it/"), h.map { it.url })
    }

    @Test fun nomiDeiGiorni() {
        val now = at(17, 22)
        assertEquals("Oggi", HistoryRules.dayLabel(at(17, 1), now, zone))
        assertEquals("Ieri", HistoryRules.dayLabel(at(16, 23), now, zone))
        assertEquals("Lunedì 14 dicembre", HistoryRules.dayLabel(at(14, 10), now, zone))
        assertEquals(at(17, 0), HistoryRules.startOfDay(now, zone))
    }

    // ------------------------------------------------------------------ schede chiuse

    @Test fun schedeChiuseSenzaHomeEConLimite() {
        val c = mutableListOf<ClosedTab>()
        HistoryRules.pushClosed(c, Tab("h", "w"), 1)
        assertTrue(c.isEmpty())
        for (i in 0 until HistoryRules.MAX_CLOSED + 3) HistoryRules.pushClosed(c, Tab("t$i", "w", "https://a.it/$i"), i.toLong())
        assertEquals(HistoryRules.MAX_CLOSED, c.size)
        assertEquals("t${HistoryRules.MAX_CLOSED + 2}", c[0].id)
    }

    @Test fun riaprireTornaDopoQuellaAperta() {
        val s = BrowserState().apply { ensureValid(now = 1) }
        val a = s.current()!!
        val b = s.addTab("https://b.it", now = 2)
        s.select(a, now = 3)
        s.closeTab(b.id, now = 4)
        HistoryRules.pushClosed(s.closed, b, 4)
        val back = s.reopen(s.closed[0], now = 5)
        assertEquals(b.id, back.id)
        assertEquals(listOf(a.id, b.id), s.tabsOf().map { it.id })
        assertEquals(back, s.current())
        assertTrue(s.closed.isEmpty())
    }

    @Test fun riaprireConWorkspaceSparito() {
        val s = BrowserState().apply { ensureValid(now = 1) }
        val t = s.reopen(ClosedTab("x", "https://a.it", "A", "sparito", 1), now = 2)
        assertEquals(s.activeWorkspace, t.workspace)
    }

    // ------------------------------------------------------------------ annunci

    private val sample = """
        [Adblock Plus 2.0]
        ! commento
        ||doubleclick.net^
        ||ads.example.com^${'$'}third-party
        ||tracker.io^${'$'}script,third-party
        ||cdn.site.com/ads/*
        ||Banner.ORG^
        @@||good.doubleclick.net^
        ##.ad-banner
        example.org##.ad
    """.trimIndent()

    @Test fun leggeSoloLeRegolePerDominio() {
        val l = AdRules.parse(sample)
        assertEquals(setOf("doubleclick.net", "ads.example.com", "banner.org"), l.block)
        assertEquals(setOf("good.doubleclick.net"), l.allow)
    }

    @Test fun bloccaSoloDaAltriSiti() {
        val l = AdRules.parse(sample)
        assertTrue(AdRules.shouldBlock("stats.g.doubleclick.net", "www.repubblica.it", l))
        assertTrue(AdRules.shouldBlock("ads.example.com", "news.it", l))
        // La pagina di doubleclick.net stessa non si tocca.
        assertFalse(AdRules.shouldBlock("ads.doubleclick.net", "doubleclick.net", l))
        assertFalse(AdRules.shouldBlock("good.doubleclick.net", "news.it", l))
        assertFalse(AdRules.shouldBlock("example.com", "news.it", l))
        assertFalse(AdRules.shouldBlock("ads.example.com", "", l))
    }

    @Test fun sitiADuePezzi() {
        assertEquals("bbc.co.uk", AdRules.siteOf("www.news.bbc.co.uk"))
        assertEquals("repubblica.it", AdRules.siteOf("www.repubblica.it"))
        assertEquals("localhost", AdRules.siteOf("localhost"))
        assertFalse(AdRules.shouldBlock("ads.bbc.co.uk", "news.bbc.co.uk", AdRules.Lists(setOf("ads.bbc.co.uk"), emptySet())))
    }

    @Test fun fileSalvatoTornaUguale() {
        val l = AdRules.parse(sample)
        val back = AdRules.deserialize(AdRules.serialize(l))
        assertEquals(l.block, back.block)
        assertEquals(l.allow, back.allow)
    }

    @Test fun indirizzoDellaLista() {
        val rev = "a".repeat(64)
        val meta = JSONObject("""{"revisions":["${"b".repeat(64)}","$rev"]}""")
        assertEquals("${AdRules.CDN}easylist/$rev/list.txt", AdRules.latestUrl("easylist", meta))
        assertNull(AdRules.latestUrl("easylist", JSONObject("""{"revisions":["../x"]}""")))
        assertNull(AdRules.latestUrl("../x", meta))
    }

    // ------------------------------------------------------------------ permessi

    @Test fun permessiPerSito() {
        val p = mutableMapOf<String, MutableMap<String, Boolean>>()
        assertNull(PermRules.decided(p, "https://meet.it", listOf("camera", "mic")))
        PermRules.remember(p, "https://meet.it", listOf("camera"), true)
        // Il microfono non è ancora deciso: si chiede.
        assertNull(PermRules.decided(p, "https://meet.it", listOf("camera", "mic")))
        PermRules.remember(p, "https://meet.it", listOf("mic"), false)
        assertEquals(false, PermRules.decided(p, "https://meet.it", listOf("camera", "mic")))
        assertEquals(true, PermRules.decided(p, "https://meet.it", listOf("camera")))
        PermRules.forget(p, "https://meet.it", "camera")
        PermRules.forget(p, "https://meet.it", "mic")
        assertTrue(p.isEmpty())
    }

    @Test fun frasiDeiPermessi() {
        assertEquals("la fotocamera e il microfono", PermRules.sentence(listOf("camera", "mic")))
        assertEquals("la posizione", PermRules.sentence(listOf("location")))
    }
}
