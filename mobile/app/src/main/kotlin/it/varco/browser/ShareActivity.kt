package it.varco.browser

import android.app.Activity
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.view.WindowInsets
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView

/** Beta 0.53: cosa arriva dal Condividi di un'altra app. */
sealed class ShareItem {
    data class Page(val url: String, val title: String) : ShareItem()
    data class Text(val text: String) : ShareItem()
    data class FileList(val uris: List<Uri>) : ShareItem()
}

object ShareRules {
    /**
     * Un testo condiviso: se è (quasi) solo un link diventa una scheda per il PC, col titolo che l'app ha messo
     * nell'oggetto o nel testo prima del link («Guarda questo: https://…»); altrimenti resta testo.
     */
    fun classify(text: String?, subject: String?): ShareItem? {
        val t = text?.trim().orEmpty()
        if (t.isEmpty()) return null
        val m = Regex("https?://\\S+").find(t)
        if (m != null) {
            val url = m.value.trimEnd('.', ',', ')', ']', '»', '"', '\'')
            val rest = (t.removeRange(m.range)).trim()
            if (UrlRules.isWebUrl(url) && rest.length <= 100 && !t.contains('\n'))
                return ShareItem.Page(url, subject?.trim()?.takeIf { it.isNotEmpty() } ?: rest.trimEnd(':', '-', '–', ' '))
        }
        return ShareItem.Text(t)
    }

    fun of(intent: Intent?): ShareItem? {
        intent ?: return null
        @Suppress("DEPRECATION")
        val streams: List<Uri> = when (intent.action) {
            Intent.ACTION_SEND_MULTIPLE -> intent.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM).orEmpty()
            Intent.ACTION_SEND -> listOfNotNull(intent.getParcelableExtra(Intent.EXTRA_STREAM))
            else -> return null
        }
        if (streams.isNotEmpty()) return ShareItem.FileList(streams)
        return classify(intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString(), intent.getStringExtra(Intent.EXTRA_SUBJECT))
    }
}

/**
 * Beta 0.53: «Manda al PC» nel Condividi di qualunque app. Un pannellino in basso, sopra l'app da cui arrivi:
 * i link vanno al PC come le schede (anche via internet, o in coda), testo e file solo sulla Wi-Fi di casa.
 * Usa lo stesso stato e lo stesso collegamento di VARCO (Shared).
 */
class ShareActivity : Activity(), Link.Listener {
    private val ui = Ui(this)
    private val handler = Handler(Looper.getMainLooper())
    private lateinit var title: TextView
    private lateinit var sub: TextView
    private lateinit var bar: ProgressBar
    private lateinit var actions: LinearLayout
    private var busy = false
    private var outId = ""
    private fun dp(v: Int) = ui.dp(v)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Shared.init(this, Shared.Parked)
        val state = Shared.state
        ui.use(Themes.byId(state.settings.theme), state.settings.mode)
        build()
        val what = ShareRules.of(intent)
        when {
            what == null -> done("Niente da mandare", "Questa app non ha condiviso un link, un testo o un file.", ok = false)
            state.link == null -> {
                show("Prima collega il PC", "In VARCO: Menu → Collega il PC, poi inquadra il QR che trovi sul PC in Impostazioni → Telefono.")
                buttons("Apri VARCO" to {
                    startActivity(Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); finish()
                }, "Chiudi" to { finish() })
            }
            else -> send(what)
        }
    }

    override fun onResume() { super.onResume(); Shared.link.listener = this }

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        if (Shared.link.listener === this) Shared.link.listener = Shared.Parked
        Shared.save()
        super.onDestroy()
    }

    private fun send(what: ShareItem) {
        val pc = Shared.state.link!!
        val link = Shared.link
        busy = true
        when (what) {
            is ShareItem.Page -> {
                show("Mando a ${pc.pcName}…", what.title.ifBlank { UrlRules.displayHost(what.url) }, progress = true)
                val out = OutTab(LinkRules.newId(), what.url, what.title, 0.0, 0.0, pc.lastTarget)
                outId = out.id
                link.send(out)
                Shared.save()
            }
            is ShareItem.Text -> {
                show("Mando a ${pc.pcName}…", what.text.replace('\n', ' ').take(140), progress = true)
                link.sendText(what.text) { error ->
                    if (error == null) done("Testo mandato a ${pc.pcName}", "Lo trovi negli avvisi del PC, con «Copia».") else done("Non mandato", error, ok = false)
                }
            }
            is ShareItem.FileList -> {
                show("Preparo…", "", progress = true)
                Thread {
                    val files = what.uris.take(20).mapNotNull { Files.describe(this, it) }
                    handler.post { sendFiles(files) }
                }.start()
            }
        }
    }

    private fun sendFiles(files: List<PhoneFile>) {
        if (isDestroyed) return
        val pc = Shared.state.link!!
        if (files.isEmpty()) return done("Non mandato", "Non riesco a leggere questi file.", ok = false)
        val name = if (files.size == 1) files[0].name else "${files.size} file"
        val total = files.sumOf { it.size }
        show("Mando a ${pc.pcName}…", "$name · ${DownloadInfo.size(total).ifEmpty { "0 kB" }}", progress = true)
        bar.isIndeterminate = total <= 0
        bar.max = 1000
        Shared.link.sendFiles(files, { Files.open(this, it) }, { sent, all ->
            if (all > 0) { bar.isIndeterminate = false; bar.progress = (sent * 1000 / all).toInt() }
            sub.text = "$name · ${DownloadInfo.size(sent).ifEmpty { "0 kB" }} di ${DownloadInfo.size(all)}"
        }) { error ->
            if (error == null) done(if (files.size == 1) "Sul PC: $name" else "$name sul PC", "In Download\\VARCO dal telefono.")
            else done("Non mandato", error, ok = false)
        }
    }

    // ------------------------------------------------------------------ collegamento

    override fun onSendResult(tab: OutTab, result: Link.SendResult) {
        Shared.save()
        if (tab.id != outId) return
        val pc = Shared.state.link?.pcName ?: "PC"
        when (result) {
            Link.SendResult.PC -> done("Aperta su $pc", if (tab.target == "ask") "Scegli sul PC dove aprirla." else "")
            Link.SendResult.RELAY -> done("Mandata via internet", "Si apre appena $pc la riceve.")
            Link.SendResult.QUEUED -> done("In coda", "$pc non risponde: parte da sola appena VARCO lo ritrova.", ok = false, wait = 3500)
            Link.SendResult.LATER -> done("In coda", "L’indirizzo è troppo lungo per internet: parte sulla Wi-Fi di casa.", ok = false, wait = 3500)
            Link.SendResult.REFUSED -> done("Non mandata", "$pc non può aprire questa pagina.", ok = false)
        }
    }

    override fun onLinkChanged() { Shared.save() }
    override fun onIncoming(tabs: List<Link.Incoming>) = Shared.Parked.onIncoming(tabs)
    override fun onIncomingText(texts: List<String>) = Shared.Parked.onIncomingText(texts)
    override fun onFileOffers(offers: List<Link.FileOffer>) = Shared.Parked.onFileOffers(offers)
    override fun onUnpaired(reason: String) { Shared.save(); if (busy) done("Non mandato", reason, ok = false) }
    override fun onSynced(bookmarks: Boolean, passwords: Boolean) { Shared.save() }

    // ------------------------------------------------------------------ pannello

    private fun build() {
        val c = ui.c
        val r = dp(24).toFloat()
        title = ui.label("", 17f, bold = true)
        sub = ui.label("", 14f, c.muted).apply { setPadding(0, dp(6), 0, 0); setLineSpacing(0f, 1.2f); maxLines = 4 }
        bar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            isIndeterminate = true
            progressTintList = ColorStateList.valueOf(c.accentInk)
            indeterminateTintList = ColorStateList.valueOf(c.accentInk)
            visibility = View.GONE
        }
        actions = ui.row().apply { gravity = Gravity.END or Gravity.CENTER_VERTICAL }
        val head = ui.row(ui.icon(R.drawable.ic_pc, 22, c.accentInk).apply { (layoutParams as? LinearLayout.LayoutParams)?.marginEnd = dp(14) })
        head.addView(ui.column(title, sub), ui.lp(0, ui.WRAP, 1f))
        val panel = ui.column(head).apply {
            background = GradientDrawable().apply { setColor(c.tile); cornerRadii = floatArrayOf(r, r, r, r, 0f, 0f, 0f, 0f); setStroke(dp(1), c.edge2) }
            setPadding(dp(22), dp(22), dp(22), dp(16))
            isClickable = true
            accessibilityPaneTitle = "Manda al PC"
            addView(bar, ui.lp(ui.MATCH, dp(18)).apply { topMargin = dp(12) })
            addView(actions, ui.lp(ui.MATCH, ui.WRAP).apply { topMargin = dp(8) })
        }
        val root = FrameLayout(this).apply {
            setOnClickListener { if (!busy) finish() }
            val wide = resources.displayMetrics.widthPixels > dp(640)
            addView(panel, FrameLayout.LayoutParams(if (wide) dp(600) else ui.MATCH, ui.WRAP, Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL))
            setOnApplyWindowInsetsListener { _, insets ->
                val nav = insets.getInsets(WindowInsets.Type.systemBars()).bottom
                panel.setPadding(dp(22), dp(22), dp(22), dp(16) + nav)
                insets
            }
        }
        window.setDecorFitsSystemWindows(false)
        setContentView(root)
    }

    private fun show(head: String, text: String, progress: Boolean = false) {
        title.text = head
        sub.text = text
        sub.visibility = if (text.isEmpty()) View.GONE else View.VISIBLE
        bar.visibility = if (progress) View.VISIBLE else View.GONE
        actions.removeAllViews()
    }

    private fun buttons(vararg list: Pair<String, () -> Unit>, strong: Boolean = true) {
        actions.removeAllViews()
        list.forEachIndexed { i, (label, run) -> actions.addView(ui.button(label, primary = strong && i == 0) { run() }, ui.lp(ui.WRAP, ui.WRAP).apply { marginStart = dp(8) }) }
    }

    /** Fine: il risultato resta un attimo, poi il pannello si chiude da solo (gli errori restano finché non chiudi). */
    private fun done(head: String, text: String, ok: Boolean = true, wait: Long = 1400) {
        if (isDestroyed) return
        busy = false
        show(head, text)
        buttons("Chiudi" to { finish() }, strong = false)
        if (ok || wait > 1400) handler.postDelayed({ if (!isFinishing) finish() }, wait)
    }
}
