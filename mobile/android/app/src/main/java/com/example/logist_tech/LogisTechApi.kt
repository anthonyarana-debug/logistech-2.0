package com.example.logist_tech

import android.net.Uri
import org.json.JSONObject
import java.net.CookieManager
import java.net.CookiePolicy
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL

data class WarehouseBox(
    val id: String, val internalId: String, val branchId: String,
    val branch: String, val product: String, val status: String,
)

class ApiFailure(val status: Int) : Exception()

/** Session material lives only in this instance and never leaves the configured origin. */
class LogisTechApi(private val origin: String = BuildConfig.API_ORIGIN) {
    private val cookies = CookieManager(null, CookiePolicy.ACCEPT_ORIGINAL_SERVER)
    private var access: String? = null
    private var csrf: String? = null

    fun login(email: String, password: String) {
        clear()
        auth("login/", JSONObject().put("email", email).put("password", password))
    }

    fun resolve(code: String): WarehouseBox {
        val box = authorized("identification/resolve/?code=${Uri.encode(code)}")
        return WarehouseBox(
            box.getString("id"), box.getString("internal_id"), box.getString("branch"),
            box.getString("branch_name"), box.getString("product_name"), box.getString("status"),
        )
    }

    fun receive(box: WarehouseBox, key: String) {
        authorized(
            "receipts/", JSONObject().put("box", box.id).put("branch", box.branchId)
                .put("result", "RECEIVED").put("reason", ""),
            key,
        )
    }

    fun logout() {
        try { request("auth/logout/", JSONObject(), csrf = csrfToken()) } finally { clear() }
    }

    private fun clear() {
        access = null
        csrf = null
        cookies.cookieStore.removeAll()
    }

    private fun csrfToken(): String {
        return csrf ?: request("auth/csrf/").getString("csrfToken").also { csrf = it }
    }

    private fun auth(path: String, body: JSONObject = JSONObject()) {
        access = request("auth/$path", body, csrf = csrfToken()).getString("access")
    }

    private fun authorized(path: String, body: JSONObject? = null, key: String? = null): JSONObject {
        try {
            return request(path, body, token = access, key = key)
        } catch (failure: ApiFailure) {
            if (failure.status != 401) throw failure
            try { auth("refresh/") } catch (refreshFailure: ApiFailure) {
                if (refreshFailure.status == 401 || refreshFailure.status == 403) {
                    clear()
                    throw ApiFailure(401)
                }
                throw refreshFailure
            }
            return request(path, body, token = access, key = key)
        }
    }

    private fun request(
        path: String, body: JSONObject? = null, csrf: String? = null,
        token: String? = null, key: String? = null,
    ): JSONObject {
        val uri = URI.create("$origin/api/v1/$path")
        val conn = URL(uri.toString()).openConnection() as HttpURLConnection
        try {
            conn.instanceFollowRedirects = false
            conn.connectTimeout = 10000
            conn.readTimeout = 12000
            conn.requestMethod = if (body == null) "GET" else "POST"
            conn.setRequestProperty("Accept", "application/json")
            cookies.get(uri, emptyMap()).forEach { (name, values) ->
                if (values.isNotEmpty()) conn.setRequestProperty(name, values.joinToString("; "))
            }
            csrf?.let {
                conn.setRequestProperty("X-CSRFToken", it)
                conn.setRequestProperty("Origin", origin)
                conn.setRequestProperty("Referer", "$origin/")
            }
            token?.let { conn.setRequestProperty("Authorization", "Bearer $it") }
            key?.let { conn.setRequestProperty("Idempotency-Key", it) }
            body?.let {
                conn.doOutput = true
                conn.setRequestProperty("Content-Type", "application/json")
                conn.outputStream.use { stream -> stream.write(it.toString().toByteArray()) }
            }
            val status = conn.responseCode
            cookies.put(uri, conn.headerFields.filterKeys { it != null })
            if (status !in 200..299) throw ApiFailure(status)
            if (status == 204) return JSONObject()
            return conn.inputStream.bufferedReader().use { JSONObject(it.readText()) }
        } finally {
            conn.disconnect()
        }
    }
}
