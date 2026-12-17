package it.varco.browser

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Beta 0.51: i colori del telefono sono quelli del PC. I vettori vengono da cssVariables() di lib/appearance-rules.cjs. */
class PaletteTest {
    private val fromPc = """
varco scuro #0e0e11 #151519 #1e1e22 #28282b #2a2a2e #38383c #ececf0 #a2a2ab #7c6cff #07070e
lime chiaro #e5e7db #f4f4ed #e9e9e2 #dfdfd9 #d4d4ce #c3c3be #1b1b1d #55555c #72931e #07070e
midnight-blue oled #000000 #0b0b0c #151516 #1f1f1f #1f1f1f #2d2d2e #ececf0 #a2a2ab #4a7fa7 #07070e
violet-dusk scuro #171319 #1c1a1f #252328 #2e2c31 #302f33 #3e3c41 #ececf0 #a2a2ab #f6c9a4 #07070e
bordeaux chiaro #e5dedc #f4f1ee #e9e6e3 #dfddda #d4d2cf #c3c1be #1b1b1d #55555c #c0294f #ffffff
grafite chiaro #e5e4e1 #f4f3ef #e9e8e4 #dfdedb #d4d3d0 #c3c2bf #1b1b1d #55555c #82848d #07070e
cyber-protocol oled #000000 #0b0b0c #151516 #1f1f1f #1f1f1f #2d2d2e #ececf0 #a2a2ab #00ff41 #07070e"""

    @Test fun ugualiAlPc() {
        for (line in fromPc.trim().lines()) {
            val f = line.split(' ')
            val theme = Themes.ALL.first { it.id == f[0] }
            val p = Themes.palette(theme, f[1])
            assertEquals(line, f.drop(2), listOf(p.ground, p.tile, p.row, p.rowHover, p.edge, p.edge2, p.text, p.muted, p.accentInk, p.onAccent).map(Themes::toHex))
        }
    }

    /** Ogni testo si legge in tutti i temi e nelle tre modalità. */
    @Test fun contrastoInTuttiITemi() {
        for (theme in Themes.ALL) for (mode in Themes.MODES) {
            val p = Themes.palette(theme, mode)
            val name = "${theme.id} $mode"
            assertTrue(name, Themes.contrast(p.text, p.tile) >= 7)
            assertTrue(name, Themes.contrast(p.muted, p.tile) >= 4.5 && Themes.contrast(p.muted, p.ground) >= 4.5)
            assertTrue(name, Themes.contrast(p.onAccent, p.accent) >= 4.5)
            assertTrue(name, Themes.contrast(p.accentInk, p.tile) >= 3)
            assertTrue(name, Themes.contrast(p.bad, p.rowHover) >= 4.5)
        }
    }
}
