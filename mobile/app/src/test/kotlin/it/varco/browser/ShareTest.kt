package it.varco.browser

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/** Beta 0.53: cosa diventa ciò che arriva dal Condividi. */
class ShareTest {
    @Test fun unLinkDiventaUnaScheda() {
        assertEquals(ShareItem.Page("https://lago.example/giro", ""), ShareRules.classify("https://lago.example/giro", null))
        assertEquals(ShareItem.Page("https://lago.example/giro", "Guarda questo giro"), ShareRules.classify("Guarda questo giro: https://lago.example/giro", null))
        assertEquals(ShareItem.Page("https://lago.example/giro", "Il giro dei laghi"), ShareRules.classify("https://lago.example/giro", "Il giro dei laghi"))
        // Punteggiatura attaccata al link
        assertEquals("https://a.example/x", (ShareRules.classify("(vedi https://a.example/x).", null) as ShareItem.Page).url)
    }

    @Test fun ilTestoRestaTesto() {
        assertEquals(ShareItem.Text("Lista spesa:\npane"), ShareRules.classify("  Lista spesa:\npane ", null))
        // Un link dentro un testo lungo o su più righe: si manda tutto il testo
        val long = "Ciao, ci vediamo sabato alle 9 al parcheggio del lago; porta il casco, la frontale, la giacca e qualcosa da mangiare per tutti. Il giro: https://lago.example/giro"
        assertEquals(ShareItem.Text(long), ShareRules.classify(long, null))
        assertEquals(ShareItem.Text("Riga uno\nhttps://a.example"), ShareRules.classify("Riga uno\nhttps://a.example", null))
        assertNull(ShareRules.classify("   ", null))
        assertNull(ShareRules.classify(null, "oggetto"))
    }

    @Test fun pezziComeSulPc() {
        assertEquals(1024 * 1024, LinkRules.FILE_CHUNK)
        assertEquals(200L * 1024 * 1024, LinkRules.MAX_FILE)
    }
}
