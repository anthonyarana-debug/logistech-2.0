package com.example.logist_tech

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.UUID

private val Petrol = Color(0xFF0B1918)
private val Panel = Color(0xFF112522)
private val Ivory = Color(0xFFF4F1E5)
private val Lime = Color(0xFFC5F278)
private val Muted = Color(0xFFB3C0B6)
private val Border = Color(0xFF35504A)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(colorScheme = darkColorScheme(
                primary = Lime, onPrimary = Petrol, background = Petrol,
                onBackground = Ivory, surface = Panel, onSurface = Ivory,
                onSurfaceVariant = Muted, outline = Border,
            )) {
                Surface(color = Petrol, contentColor = Ivory) { Warehouse() }
            }
        }
    }
}

@Composable
private fun Warehouse() {
    val api = remember { LogisTechApi() }
    val scope = rememberCoroutineScope()
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }
    var signedIn by remember { mutableStateOf(false) }
    var scanning by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var box by remember { mutableStateOf<WarehouseBox?>(null) }
    var confirmed by remember { mutableStateOf(false) }
    var receiptKey by remember { mutableStateOf("") }

    fun <T> runRequest(request: () -> T, done: (T) -> Unit) {
        if (busy) return
        error = null
        busy = true
        scope.launch {
            try {
                done(withContext(Dispatchers.IO) { request() })
            } catch (failure: ApiFailure) {
                error = when (failure.status) {
                    401 -> if (signedIn) "Session expired. Sign in again." else "Check your email and password."
                    403 -> "This account cannot use the selected operation."
                    404 -> "Box unavailable. Check the label and try again."
                    409 -> "The box may have changed. Look it up again before confirming."
                    429 -> "Too many attempts. Wait and try again."
                    else -> "The service could not complete this request. Try again."
                }
                if (failure.status == 401 && signedIn) {
                    signedIn = false
                    scanning = false
                    box = null
                }
            } catch (cancelled: CancellationException) {
                throw cancelled
            } catch (_: Exception) {
                error = "Connection unavailable. Check your network and retry."
            } finally { busy = false }
        }
    }

    fun resolve(value: String) {
        if (busy || value.isBlank()) return
        scanning = false
        box = null
        confirmed = false
        code = value
        runRequest({ api.resolve(value.trim()) }) {
            box = it
            receiptKey = UUID.randomUUID().toString()
        }
    }

    Column(
        Modifier.fillMaxSize().background(Petrol).safeDrawingPadding().imePadding()
            .verticalScroll(rememberScrollState()).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(13.dp),
    ) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween) {
            Text("LogisTech 2.0", color = Lime, fontSize = 25.sp, fontWeight = FontWeight.Bold)
            if (signedIn) TextButton(enabled = !busy, onClick = {
                runRequest({ api.logout() }) {
                    signedIn = false; box = null; code = ""; scanning = false; confirmed = false
                }
            }) { Text("Sign out") }
        }
        HorizontalDivider(color = Border)
        if (BuildConfig.DEBUG) Text("LOCAL TEST API", color = Muted, fontFamily = FontFamily.Monospace, fontSize = 11.sp)
        if (!signedIn) {
            Text("Every box leaves a trace.", fontSize = 38.sp, lineHeight = 39.sp,
                fontWeight = FontWeight.Black, color = Ivory)
            Image(painterResource(R.drawable.trace_carton), null,
                Modifier.fillMaxWidth().height(136.dp), contentScale = ContentScale.Crop)
            OutlinedTextField(email, { email = it }, label = { Text("Email address") },
                modifier = Modifier.fillMaxWidth(), singleLine = true, enabled = !busy,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email))
            OutlinedTextField(password, { password = it }, label = { Text("Password") },
                modifier = Modifier.fillMaxWidth(), singleLine = true, enabled = !busy,
                visualTransformation = PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password))
            Button(modifier = Modifier.fillMaxWidth(), enabled = !busy && email.isNotBlank() && password.isNotBlank(),
                onClick = {
                    val submittedEmail = email.trim()
                    val submittedPassword = password
                    password = ""
                    runRequest({ api.login(submittedEmail, submittedPassword) }) { signedIn = true }
                }) { Text("Sign in") }
        } else {
            Text("Scan station", fontSize = 34.sp, fontWeight = FontWeight.Black)
            if (scanning) WarehouseCamera(::resolve)
            else Box(Modifier.fillMaxWidth().height(108.dp).background(Panel).border(1.dp, Border),
                contentAlignment = Alignment.Center) {
                Text("QR CAMERA / READY", color = Lime, fontFamily = FontFamily.Monospace)
            }
            OutlinedButton(modifier = Modifier.fillMaxWidth(), enabled = !busy,
                onClick = { scanning = !scanning }) { Text(if (scanning) "Close camera" else "Open camera") }
            OutlinedTextField(code, { code = it.take(100) }, modifier = Modifier.fillMaxWidth(),
                label = { Text("QR or internal ID") }, singleLine = true, enabled = !busy)
            Button(modifier = Modifier.fillMaxWidth(), enabled = !busy && code.isNotBlank(),
                onClick = { resolve(code) }) { Text("Find box") }
            box?.let { entry ->
                Column(Modifier.fillMaxWidth().background(Panel).border(1.dp, Border).padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(entry.internalId, color = Lime, fontFamily = FontFamily.Monospace)
                    Text(entry.product, fontWeight = FontWeight.SemiBold)
                    Text(entry.branch, color = Muted)
                    Text(entry.status.lowercase().replaceFirstChar { it.uppercase() }, color = Lime)
                    if (entry.status == "REGISTERED") {
                        Button(modifier = Modifier.fillMaxWidth(), enabled = !busy, onClick = {
                            val key = receiptKey
                            runRequest({ api.receive(entry, key) }) {
                                box = entry.copy(status = "RECEIVED")
                                confirmed = true
                            }
                        }) { Text("Confirm receipt") }
                    }
                    if (confirmed) Text("Receipt recorded in web history.", color = Lime)
                }
            }
        }
        if (busy) LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
        error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
    }
}
