package it.varco.browser

import org.json.JSONArray
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class UpdateRulesTest {
    private val base = "https://github.com/wolfpredator-byte/browser-beta-01/releases/download"
    private fun release(tag: String, vararg files: String, extra: String = "") =
        """{"tag_name":"v$tag"$extra,"assets":[${files.joinToString(",") { """{"name":"$it","browser_download_url":"$base/v$tag/$it"}""" }}]}"""

    @Test fun confrontaLeVersioni() {
        assertTrue(UpdateRules.isNewer("0.51.1", "0.51.0"))
        assertTrue(UpdateRules.isNewer("0.100.0", "0.51.9"))
        assertFalse(UpdateRules.isNewer("0.51.0", "0.51.0"))
        assertFalse(UpdateRules.isNewer("0.33.0", "0.51.0"))
        assertFalse(UpdateRules.isNewer("", "0.51.0"))
    }

    /** L'ultima release può essere solo per il PC: conta la più nuova che ha l'APK. */
    @Test fun saltaLeReleaseSenzaApk() {
        val list = JSONArray("[" + listOf(
            release("0.54.0", "VARCO.Setup.0.54.0.exe"),
            release("0.53.0", "VARCO-Android-0.53.0.apk", extra = ""","prerelease":true"""),
            release("0.51.0", "VARCO.Setup.0.51.0.exe", "VARCO-Android-0.51.0.apk"),
            release("0.52.0", "VARCO-Android-0.52.0.apk"),
        ).joinToString(",") + "]")
        assertEquals(UpdateRules.Found("0.52.0", "$base/v0.52.0/VARCO-Android-0.52.0.apk"), UpdateRules.newest(list))
    }

    @Test fun soloDalRepositoryDiVarco() {
        assertNull(UpdateRules.newest(JSONArray("""[{"tag_name":"v9.0.0","assets":[{"name":"VARCO-Android-9.0.0.apk","browser_download_url":"https://example.com/VARCO-Android-9.0.0.apk"}]}]""")))
        assertNull(UpdateRules.newest(JSONArray("[]")))
    }
}
