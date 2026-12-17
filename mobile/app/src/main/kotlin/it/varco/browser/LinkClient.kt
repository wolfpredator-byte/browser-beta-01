package it.varco.browser

import org.json.JSONObject
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.HttpURLConnection
import java.net.InetAddress
import java.net.URL

/**
 * Beta 0.31: la parte di rete del collegamento, senza Android (solo Java), così si prova anche dal PC
 * contro VARCO acceso (LinkLiveTest). Chiamare solo da un thread in background: le funzioni aspettano la rete.
 */
class LinkClient {
    /** Il PC ha risposto 403: non conosce questo telefono (o il QR è scaduto). */
    class Unknown : Exception()

    /** L'indirizzo del PC: ultimo buono, quelli del QR, poi broadcast. */
    fun findHost(config: LinkConfig): Pair<String, Int>? {
        val candidates = (listOf(config.lastHost) + config.hosts).filter { it.isNotBlank() }.distinct()
        for (h in candidates) if (ping(h, config.port)) return h to config.port
        return discover(config.pcId)
    }

    /** Basta che la porta risponda (anche con un errore): il PC c'è. */
    private fun ping(host: String, port: Int): Boolean = try {
        val c = URL("http://$host:$port/v1").openConnection() as HttpURLConnection
        c.connectTimeout = 1200
        c.readTimeout = 1500
        c.requestMethod = "GET"
        val code = c.responseCode
        c.disconnect()
        code in 200..499
    } catch (_: Exception) { false }

    private fun discover(pcId: String): Pair<String, Int>? = try {
        DatagramSocket().use { s ->
            s.broadcast = true
            s.soTimeout = 1500
            val ask = "VARCO?$pcId".toByteArray()
            s.send(DatagramPacket(ask, ask.size, InetAddress.getByName("255.255.255.255"), LinkRules.DISCOVERY_PORT))
            val buf = ByteArray(256)
            val deadline = System.currentTimeMillis() + 1500
            var found: Pair<String, Int>? = null
            while (found == null && System.currentTimeMillis() < deadline) {
                val p = DatagramPacket(buf, buf.size)
                s.receive(p)
                val text = String(p.data, 0, p.length)
                if (text.startsWith("VARCO!$pcId:")) found = (p.address.hostAddress ?: continue) to text.substringAfterLast(':').toInt()
            }
            found
        }
    } catch (_: Exception) { null }

    /** Beta 0.32: pubblica una busta su ntfy (fuori casa). */
    fun publish(server: String, topic: String, body: String) {
        val c = URL("$server/$topic").openConnection() as HttpURLConnection
        try {
            c.connectTimeout = 5000
            c.readTimeout = 8000
            c.requestMethod = "POST"
            c.doOutput = true
            c.setRequestProperty("Firebase", "no")
            c.setRequestProperty("Content-Type", "text/plain")
            c.outputStream.use { it.write(body.toByteArray()) }
            if (c.responseCode != 200) throw Exception("ntfy ha risposto ${c.responseCode}")
        } finally {
            c.disconnect()
        }
    }

    data class RelayMessage(val id: String, val text: String)

    /** I messaggi arrivati su un argomento di ntfy dopo since (id dell'ultimo letto, oppure "12h"). */
    fun poll(server: String, topic: String, since: String): List<RelayMessage> {
        val c = URL("$server/$topic/json?poll=1&since=${java.net.URLEncoder.encode(since, "UTF-8")}").openConnection() as HttpURLConnection
        try {
            c.connectTimeout = 5000
            c.readTimeout = 8000
            if (c.responseCode != 200) throw Exception("ntfy ha risposto ${c.responseCode}")
            return c.inputStream.bufferedReader().readLines().mapNotNull { line ->
                runCatching { JSONObject(line) }.getOrNull()?.takeIf { it.optString("event") == "message" }?.let { RelayMessage(it.optString("id"), it.optString("message")) }
            }
        } finally {
            c.disconnect()
        }
    }

    /** Manda un messaggio cifrato e restituisce la risposta decifrata. */
    /** slow: un pezzo di file (1 MB), che chiede più tempo. */
    fun post(config: LinkConfig, host: String, port: Int, type: String, fields: JSONObject, slow: Boolean = false): JSONObject {
        val key = LinkRules.deriveKey(LinkRules.fromB64u(config.secret))
        val box = LinkRules.seal(key, config.deviceId, LinkRules.message(type, fields).toString())
        val body = JSONObject().put("d", config.deviceId).put("n", box.n).put("c", box.c).toString().toByteArray()
        val c = URL("http://$host:$port/v1").openConnection() as HttpURLConnection
        try {
            c.connectTimeout = 2500
            c.readTimeout = if (slow) 30000 else 5000
            c.requestMethod = "POST"
            c.doOutput = true
            c.setRequestProperty("Content-Type", "application/json")
            c.outputStream.use { it.write(body) }
            val code = c.responseCode
            val text = (if (code in 200..299) c.inputStream else c.errorStream)?.bufferedReader()?.use { it.readText() } ?: ""
            if (code == 403) throw Unknown()
            if (code != 200) throw Exception(if (code == 409) "Il PC non accetta il messaggio: controlla che data e ora del telefono e del PC siano giuste" else "VARCO sul PC ha avuto un errore ($code)")
            val o = JSONObject(text)
            val plain = LinkRules.open(key, config.deviceId, o.optString("n"), o.optString("c")) ?: throw Exception("Risposta del PC non valida")
            return JSONObject(plain)
        } finally {
            c.disconnect()
        }
    }
}
