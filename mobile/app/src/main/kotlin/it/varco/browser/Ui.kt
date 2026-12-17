package it.varco.browser

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Bitmap
import android.graphics.Outline
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.text.InputType
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.view.ViewOutlineProvider
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import kotlin.math.abs

/**
 * I mattoncini dell'interfaccia. Beta 0.51: colori e modalità (scuro, chiaro, OLED) sono quelli del PC (Themes.palette);
 * niente vetro: barre e pannelli sono pieni, così si leggono sopra ogni pagina.
 */
class Ui(val ctx: Context) {
    var theme: VarcoTheme = Themes.ALL.first()
        private set
    var mode = "scuro"
        private set
    var c: Palette = Themes.palette(theme, mode)
        private set

    fun use(theme: VarcoTheme, mode: String) {
        this.theme = theme
        this.mode = mode
        c = Themes.palette(theme, mode)
    }

    val MATCH = ViewGroup.LayoutParams.MATCH_PARENT
    val WRAP = ViewGroup.LayoutParams.WRAP_CONTENT

    fun dp(v: Float): Int = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, ctx.resources.displayMetrics).toInt()
    fun dp(v: Int) = dp(v.toFloat())

    fun round(fill: Int, radius: Float, stroke: Int = 0, strokeWidth: Float = 1f) = GradientDrawable().apply {
        setColor(fill)
        cornerRadius = dp(radius).toFloat()
        if (stroke != 0) setStroke(dp(strokeWidth).coerceAtLeast(1), stroke)
    }

    fun dotDrawable(color: Int) = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(color) }

    /** Sfondo che risponde al tocco. */
    fun pressable(fill: Int, radius: Float, stroke: Int = 0): RippleDrawable =
        RippleDrawable(ColorStateList.valueOf(Themes.alpha(c.text, .16f)), round(fill, radius, stroke), round(0xFFFFFFFF.toInt(), radius))

    fun label(s: String = "", size: Float = 15f, color: Int = c.text, bold: Boolean = false) = TextView(ctx).apply {
        text = s
        setTextColor(color)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
        typeface = if (bold) Typeface.create("sans-serif-medium", Typeface.NORMAL) else Typeface.create("sans-serif", Typeface.NORMAL)
        includeFontPadding = false
    }

    fun line(s: String, size: Float = 15f, color: Int = c.text, bold: Boolean = false) = label(s, size, color, bold).apply {
        isSingleLine = true
        ellipsize = TextUtils.TruncateAt.END
    }

    fun icon(res: Int, size: Int = 21, tint: Int = c.text) = ImageView(ctx).apply {
        setImageResource(res)
        imageTintList = ColorStateList.valueOf(tint)
        layoutParams = LinearLayout.LayoutParams(dp(size), dp(size))
    }

    /** Pulsante con un'icona, 48 dp: la misura comoda per un dito. */
    fun iconButton(res: Int, desc: String, tint: Int = c.text, size: Int = 21, onClick: (View) -> Unit) = FrameLayout(ctx).apply {
        contentDescription = desc
        tooltipText = desc
        background = pressable(0, 24f)
        addView(icon(res, size, tint).apply { layoutParams = FrameLayout.LayoutParams(dp(size), dp(size), Gravity.CENTER) })
        layoutParams = LinearLayout.LayoutParams(dp(48), dp(48))
        asButton(onClick)
    }

    fun View.asButton(onClick: (View) -> Unit) {
        isClickable = true
        isFocusable = true
        setOnClickListener(onClick)
    }

    fun row(vararg views: View, gravity: Int = Gravity.CENTER_VERTICAL) = LinearLayout(ctx).apply {
        orientation = LinearLayout.HORIZONTAL
        this.gravity = gravity
        views.forEach { addView(it) }
    }

    fun column(vararg views: View) = LinearLayout(ctx).apply {
        orientation = LinearLayout.VERTICAL
        views.forEach { addView(it) }
    }

    fun lp(w: Int, h: Int, weight: Float = 0f) = LinearLayout.LayoutParams(w, h, weight)
    fun space(w: Int, h: Int) = View(ctx).apply { layoutParams = lp(dp(w), dp(h)) }

    fun dot(color: Int, size: Int = 10) = View(ctx).apply {
        background = dotDrawable(color)
        layoutParams = lp(dp(size), dp(size))
    }

    /** L'icona di un sito, oppure la sua lettera. */
    fun favicon(bmp: Bitmap?, name: String, size: Int = 28): View {
        val radius = size * .29f
        if (bmp != null) return FrameLayout(ctx).apply {
            background = round(c.rowHover, radius)
            val inner = (size * .64f).toInt()
            addView(ImageView(ctx).apply { setImageBitmap(bmp) }, FrameLayout.LayoutParams(dp(inner), dp(inner), Gravity.CENTER))
            layoutParams = lp(dp(size), dp(size))
        }
        return label((name.firstOrNull { it.isLetterOrDigit() } ?: '?').uppercase(), size * .46f, c.text, bold = true).apply {
            setTextSize(TypedValue.COMPLEX_UNIT_DIP, size * .46f)
            gravity = Gravity.CENTER
            background = round(c.rowHover, radius)
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
            layoutParams = lp(dp(size), dp(size))
        }
    }

    /** Riga di un elenco o di un menu: a sinistra icona, pallino o sito; titolo e sottotitolo; a destra un valore o un controllo. */
    fun item(lead: View?, title: String, sub: String? = null, value: String? = null, strong: Boolean = false, end: View? = null, onClick: ((View) -> Unit)? = null) = row().apply {
        background = pressable(0, 12f)
        setPadding(dp(12), dp(8), dp(if (end is FrameLayout) 2 else 12), dp(8))
        minimumHeight = dp(50)
        if (lead != null) addView(lead.apply { (layoutParams as LinearLayout.LayoutParams).marginEnd = dp(14) })
        addView(column(line(title, bold = strong)).apply {
            if (!sub.isNullOrEmpty()) addView(line(sub, 12.5f, c.muted).apply { setPadding(0, dp(4), 0, 0) })
        }, lp(0, WRAP, 1f))
        if (value != null) addView(line(value, 13f, c.muted).apply { maxWidth = dp(150); setPadding(dp(10), 0, 0, 0) })
        if (end != null) addView(end)
        if (onClick != null) asButton(onClick)
    }

    fun item(res: Int, title: String, sub: String? = null, value: String? = null, strong: Boolean = false, end: View? = null, onClick: ((View) -> Unit)? = null) =
        item(icon(res, 21, if (strong) c.accentInk else c.muted), title, sub, value, strong, end, onClick)

    /** Riga con un interruttore. */
    fun toggle(res: Int, title: String, sub: String? = null, on: Boolean, onChange: (Boolean) -> Unit): View {
        var value = on
        val knob = View(ctx)
        val track = FrameLayout(ctx).apply { addView(knob, FrameLayout.LayoutParams(dp(15), dp(15), Gravity.CENTER_VERTICAL)) }
        fun draw() {
            track.background = round(if (value) c.accent else c.edge2, 13f, if (value) c.accentInk else c.muted, 1.5f)
            knob.background = dotDrawable(if (value) c.onAccent else c.muted)
            (knob.layoutParams as FrameLayout.LayoutParams).leftMargin = dp(if (value) 22 else 5)
            knob.requestLayout()
        }
        draw()
        val holder = row(track.apply { layoutParams = lp(dp(42), dp(25)) })
        return item(res, title, sub, end = holder) { v ->
            value = !value
            draw()
            v.stateDescription = if (value) "Attivo" else "Spento"
            onChange(value)
        }.apply { stateDescription = if (value) "Attivo" else "Spento" }
    }

    /** Titolo di un gruppo di righe. */
    fun group(s: String) = label(s, 13f, c.muted, bold = true).apply { setPadding(dp(12), dp(18), dp(12), dp(8)); isAccessibilityHeading = true }
    fun note(s: String) = label(s, 13.5f, c.muted).apply { setPadding(dp(12), dp(6), dp(12), dp(12)); setLineSpacing(0f, 1.25f) }
    fun divider() = View(ctx).apply { setBackgroundColor(c.edge); layoutParams = lp(MATCH, dp(1)).apply { setMargins(dp(12), dp(6), dp(12), dp(6)) } }

    fun chip(title: String, dot: Int? = null, res: Int = 0, selected: Boolean = false, count: Int? = null, onClick: (View) -> Unit) = row().apply {
        val ink = if (selected) c.onAccent else c.text
        background = pressable(if (selected) c.accent else c.row, 14f)
        setPadding(dp(14), 0, dp(14), 0)
        minimumHeight = dp(46)
        if (dot != null) addView(View(ctx).apply {
            background = dotDrawable(dot).apply { if (selected) setStroke(dp(1.5f), ink) }
            layoutParams = lp(dp(11), dp(11)).apply { marginEnd = dp(9) }
        })
        if (res != 0) addView(icon(res, 18, ink).apply { if (title.isNotEmpty()) (layoutParams as LinearLayout.LayoutParams).marginEnd = dp(9) })
        if (title.isNotEmpty()) addView(label(title, 14f, ink, bold = selected))
        if (count != null) addView(label(count.toString(), 12f, ink).apply { setPadding(dp(8), 0, 0, 0) })
        layoutParams = lp(WRAP, WRAP).apply { marginEnd = dp(7) }
        isSelected = selected
        asButton(onClick)
    }

    /** Pulsante pieno (primary) o neutro. */
    fun button(title: String, primary: Boolean = false, danger: Boolean = false, onClick: (View) -> Unit) =
        label(title, 15f, if (primary) c.onAccent else if (danger) c.bad else c.text, bold = true).apply {
            gravity = Gravity.CENTER
            background = pressable(if (primary) c.accent else c.rowHover, 13f)
            setPadding(dp(18), dp(6), dp(18), dp(6))
            minHeight = dp(48)
            asButton(onClick)
        }

    /** Scelta fra poche voci, tutte in vista. */
    fun segmented(options: List<Pair<String, String>>, selected: String, onPick: (String) -> Unit) = row().apply {
        background = round(c.tile, 14f)
        setPadding(dp(4), dp(4), dp(4), dp(4))
        for ((key, text) in options) addView(label(text, 14f, if (key == selected) c.onAccent else c.text, bold = key == selected).apply {
            gravity = Gravity.CENTER
            background = pressable(if (key == selected) c.accent else 0, 11f)
            minHeight = dp(46)
            isSelected = key == selected
            asButton { if (key != selected) onPick(key) }
        }, lp(0, WRAP, 1f))
        layoutParams = lp(MATCH, WRAP).apply { setMargins(dp(4), dp(2), dp(4), dp(8)) }
    }

    fun edit(hintText: String, value: String = "") = EditText(ctx).apply {
        setText(value)
        hint = hintText
        setHintTextColor(c.muted)
        setTextColor(c.text)
        highlightColor = Themes.alpha(c.accentInk, .35f)
        textCursorDrawable = round(c.accentInk, 1f).apply { setSize(dp(2), dp(20)) }
        textSize = 16f
        isSingleLine = true
        inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
        background = null
        setPadding(0, 0, 0, 0)
    }

    /** Campo di ricerca con la lente; i pulsanti a destra li aggiunge chi lo usa. */
    fun field(input: EditText, vararg end: View) = row(icon(R.drawable.ic_search, 18, c.muted).apply { (layoutParams as LinearLayout.LayoutParams).marginEnd = dp(10) }).apply {
        background = round(c.row, 17f, c.edge2)
        setPadding(dp(14), 0, dp(2), 0)
        minimumHeight = dp(50)
        addView(input, lp(0, dp(50), 1f))
        end.forEach { addView(it) }
    }

    fun clip(v: View, radius: Float) {
        v.outlineProvider = object : ViewOutlineProvider() {
            override fun getOutline(view: View, outline: Outline) = outline.setRoundRect(0, 0, view.width, view.height, dp(radius).toFloat())
        }
        v.clipToOutline = true
    }

    /** Sempre con la stessa tag: così chi ridisegna una pagina ritrova dov'era lo scorrimento. */
    fun scroll(content: View) = ScrollView(ctx).apply {
        tag = SCROLL
        isVerticalScrollBarEnabled = false
        isFillViewport = true
        addView(content)
    }

    companion object { const val SCROLL = "scroll" }
}

/** Beta 0.51: una scheda della griglia che si chiude trascinandola di lato. */
class SwipeCard(ctx: Context, private val onSwiped: () -> Unit) : LinearLayout(ctx) {
    private val slop = ViewConfiguration.get(ctx).scaledTouchSlop
    private var downX = 0f
    private var downY = 0f
    private var dragging = false

    init { orientation = VERTICAL }

    override fun onInterceptTouchEvent(e: MotionEvent): Boolean {
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN -> { downX = e.rawX; downY = e.rawY; dragging = false }
            MotionEvent.ACTION_MOVE -> if (startsDrag(e)) return true
        }
        return false
    }

    private fun startsDrag(e: MotionEvent): Boolean {
        val dx = abs(e.rawX - downX)
        if (dragging || dx <= slop * 1.5f || dx < abs(e.rawY - downY) * 1.4f) return false
        dragging = true
        parent.requestDisallowInterceptTouchEvent(true)
        return true
    }

    /** Finché non si trascina, tocco e pressione lunga restano quelli normali di Android. */
    override fun onTouchEvent(e: MotionEvent): Boolean {
        if (!dragging && !(e.actionMasked == MotionEvent.ACTION_MOVE && startsDrag(e))) return super.onTouchEvent(e)
        when (e.actionMasked) {
            MotionEvent.ACTION_MOVE -> {
                if (translationX == 0f) MotionEvent.obtain(e).let { it.action = MotionEvent.ACTION_CANCEL; super.onTouchEvent(it); it.recycle() }
                translationX = e.rawX - downX
                alpha = 1f - (abs(translationX) / width.coerceAtLeast(1)).coerceAtMost(.7f)
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                dragging = false
                if (e.actionMasked == MotionEvent.ACTION_UP && abs(translationX) > width * .4f) onSwiped()
                else animate().translationX(0f).alpha(1f).setDuration(160).start()
            }
        }
        return true
    }
}
