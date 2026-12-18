package it.varco.browser

import org.junit.Assert.assertEquals
import org.junit.Test

/** Beta 0.54: il CSV per Bitwarden è identico a quello del PC (lib/bitwarden-rules.cjs). */
class BitwardenTest {
    @Test fun csvUgualeAlPc() {
        val csv = SyncRules.bitwardenCsv(listOf(
            PwEntry("https://www.sentieri.example", "anna", "p,a\"ss", 1),
            PwEntry("https://mail.example", "", "x\ny", 2),
            PwEntry("https://tolta.example", "bob", "", 3, del = true),
        ))
        // Uscita di bitwardenCsv del PC con gli stessi dati.
        assertEquals("folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp\r\n" +
            "VARCO,,login,sentieri.example,,,0,https://www.sentieri.example,anna,\"p,a\"\"ss\",\r\n" +
            "VARCO,,login,mail.example,,,0,https://mail.example,,\"x\ny\",\r\n", csv)
    }

    @Test fun vuoto() {
        assertEquals("folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp\r\n", SyncRules.bitwardenCsv(emptyList()))
    }
}
