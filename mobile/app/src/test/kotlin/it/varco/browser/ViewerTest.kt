package it.varco.browser

import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File

/** Beta 0.56: il visualizzatore del telefono riconosce i file come quello del PC. */
class ViewerTest {
    @Test fun stessiTipiDelPc() {
        val js = File("../../lib/viewer-rules.cjs")
        assumeTrue("lib/viewer-rules.cjs non c'è (copia delle prove)", js.exists())
        val text = js.readText()
        val block = text.substringAfter("const KINDS={").substringBefore("};")
        val pc = Regex("(\\w+):\\[([^\\]]*)\\]").findAll(block).associate { m ->
            m.groupValues[1] to Regex("'([^']*)'").findAll(m.groupValues[2]).map { it.groupValues[1] }.toList()
        }
        assertEquals(pc.keys.toList(), ViewerRules.KINDS.keys.toList())
        for ((k, v) in pc) assertEquals("tipo $k", v, ViewerRules.KINDS[k])
    }

    @Test fun tipoDalNomeODaAndroid() {
        assertEquals("pdf", ViewerRules.kindOf("Fattura.PDF"))
        assertEquals("model", ViewerRules.kindOf("pezzo.stl"))
        assertEquals("code", ViewerRules.kindOf("Dockerfile"))
        assertEquals("image", ViewerRules.kindOf("foto", "image/heic"))
        assertEquals("sheet", ViewerRules.kindOf("conti", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
        assertEquals("binary", ViewerRules.kindOf("archivio.7z", "application/x-7z-compressed"))
        assertEquals("text/plain; charset=utf-8", ViewerRules.contentTypeOf("pagina.html"))
        assertEquals("video/mp4", ViewerRules.contentTypeOf("film.mp4"))
    }

    @Test fun pezziDiFile() {
        assertNull(ViewerRules.parseRange(null, 1000))
        assertEquals(100L to 199L, ViewerRules.parseRange("bytes=100-199", 1000))
        assertEquals(900L to 999L, ViewerRules.parseRange("bytes=-100", 1000))
        assertEquals(500L to 999L, ViewerRules.parseRange("bytes=500-", 1000))
        assertEquals(ViewerRules.INVALID, ViewerRules.parseRange("bytes=2000-", 1000))
        assertEquals(ViewerRules.INVALID, ViewerRules.parseRange("righe=1-2", 1000))
    }

    @Test fun paginePdf() {
        assertEquals(1080 to 1528, ViewerRules.pageSize(595, 842, 1080))
        assertEquals(2400 to 3396, ViewerRules.pageSize(595, 842, 9999))
        assertEquals(200 to 6000, ViewerRules.pageSize(10, 100000, 50))
    }
}
