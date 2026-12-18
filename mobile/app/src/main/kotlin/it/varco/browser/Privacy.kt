package it.varco.browser


import android.webkit.CookieManager
import android.webkit.WebView
import androidx.webkit.ProfileStore
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

/**
 * Beta 0.55: la password di un workspace. Si salva solo un'impronta (PBKDF2-SHA256 con sale casuale), mai la password:
 * nemmeno VARCO la può leggere. Formato: p1$giri$sale$impronta.
 */
object LockRules {
    const val MIN = 4
    private const val ROUNDS = 60_000
    /** Dopo 5 tentativi sbagliati si aspetta, ogni volta un po' di più (30 s, 60 s, … fino a 5 minuti). */
    const val FREE_TRIES = 5

    fun hash(password: String, rounds: Int = ROUNDS, salt: ByteArray = ByteArray(16).also { SecureRandom().nextBytes(it) }): String =
        "p1\$$rounds\$${b64(salt)}\$${b64(derive(password, salt, rounds))}"

    fun check(password: String, stored: String): Boolean {
        val p = stored.split('$')
        if (!valid(stored)) return false
        val rounds = p[1].toInt()
        val salt = java.util.Base64.getUrlDecoder().decode(p[2])
        return MessageDigest.isEqual(derive(password, salt, rounds), java.util.Base64.getUrlDecoder().decode(p[3]))
    }

    fun valid(stored: String): Boolean {
        val p = stored.split('$')
        return p.size == 4 && p[0] == "p1" && (p[1].toIntOrNull() ?: 0) in 1000..10_000_000 && p[2].isNotEmpty() && p[3].isNotEmpty()
    }

    /** Cosa non va nella password nuova, o null se va bene. */
    fun problem(password: String, again: String): String? = when {
        password.length < MIN -> "Almeno $MIN caratteri"
        password != again -> "Le due password non sono uguali"
        else -> null
    }

    /** Quanto aspettare (ms) dopo n tentativi sbagliati di fila. */
    fun waitAfter(fails: Int): Long = if (fails < FREE_TRIES) 0 else minOf(300_000L, 30_000L shl minOf(4, fails - FREE_TRIES))

    private fun derive(password: String, salt: ByteArray, rounds: Int): ByteArray =
        SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(PBEKeySpec(password.toCharArray(), salt, rounds, 256)).encoded

    private fun b64(b: ByteArray) = java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(b)
}

/**
 * Beta 0.55: le schede in incognito usano un profilo della WebView tutto loro (cookie, cache, archivio dei siti),
 * cancellato quando chiudi l'ultima e a ogni avvio. Serve Android System WebView 110 o più nuovo: altrimenti
 * VARCO non ricorda comunque pagine e schede, ma i cookie restano in comune (lo dice nella Home in incognito).
 */
object Incognito {
    const val PROFILE = "varco-incognito"

    val separate: Boolean by lazy { try { WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE) } catch (_: Throwable) { false } }

    /** Da chiamare subito dopo aver creato la WebView, prima di qualunque altra cosa. */
    fun attach(v: WebView) {
        if (!separate) return
        try { ProfileStore.getInstance().getOrCreateProfile(PROFILE); WebViewCompat.setProfile(v, PROFILE) } catch (_: Throwable) { }
    }

    fun cookies(): CookieManager =
        if (separate) try { ProfileStore.getInstance().getProfile(PROFILE)?.cookieManager } catch (_: Throwable) { null } ?: CookieManager.getInstance()
        else CookieManager.getInstance()

    /** Cancella tutto ciò che i siti hanno lasciato in incognito. Riesce solo quando nessuna pagina in incognito è aperta. */
    fun wipe() {
        if (!separate) return
        try { ProfileStore.getInstance().deleteProfile(PROFILE) } catch (_: Throwable) { }
    }
}
