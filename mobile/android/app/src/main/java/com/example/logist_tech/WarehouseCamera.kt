package com.example.logist_tech

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.CameraSelector
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.Observer
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import java.util.concurrent.atomic.AtomicBoolean

/** CameraX + ML Kit QR analysis adapted from the original LogisTech scanner. */
@SuppressLint("MissingPermission")
@androidx.annotation.OptIn(ExperimentalGetImage::class)
@Composable
fun WarehouseCamera(onCode: (String) -> Unit) {
    val context = LocalContext.current
    val lifecycle = LocalLifecycleOwner.current
    val callback by rememberUpdatedState(onCode)
    var permitted by remember {
        mutableStateOf(ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED)
    }
    var failed by remember { mutableStateOf(false) }
    var streaming by remember { mutableStateOf(false) }
    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
        permitted = it
    }

    Box(Modifier.fillMaxWidth().aspectRatio(1.6f).background(Color(0xFF142E29)), contentAlignment = Alignment.Center) {
        when {
            !permitted -> Button(onClick = { permission.launch(Manifest.permission.CAMERA) }) { Text("Allow camera") }
            failed -> Column(
                modifier = Modifier.padding(horizontal = 32.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text("Camera unavailable", style = MaterialTheme.typography.titleMedium)
                Text("Enter the internal ID below.", style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center)
            }
            else -> {
                val view = remember { PreviewView(context).apply { implementationMode = PreviewView.ImplementationMode.COMPATIBLE } }
                AndroidView(factory = { view }, modifier = Modifier.fillMaxSize())
                DisposableEffect(lifecycle, view) {
                    val live = AtomicBoolean(true)
                    val found = AtomicBoolean(false)
                    val detector = BarcodeScanning.getClient(
                        BarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE).build()
                    )
                    val executor = ContextCompat.getMainExecutor(context)
                    val camera = ProcessCameraProvider.getInstance(context)
                    val preview = Preview.Builder().build().also { it.setSurfaceProvider(view.surfaceProvider) }
                    val streamObserver = Observer<PreviewView.StreamState> {
                        streaming = it == PreviewView.StreamState.STREAMING
                    }
                    view.previewStreamState.observe(lifecycle, streamObserver)
                    val analysis = ImageAnalysis.Builder().setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST).build()
                    analysis.setAnalyzer(executor) { frame ->
                        val image = frame.image
                        if (image == null || !live.get() || found.get()) frame.close()
                        else detector.process(InputImage.fromMediaImage(image, frame.imageInfo.rotationDegrees))
                            .addOnSuccessListener { codes ->
                                val code = codes.firstNotNullOfOrNull { it.rawValue }
                                if (code != null && live.get() && found.compareAndSet(false, true)) callback(code)
                            }.addOnCompleteListener { frame.close() }
                    }
                    camera.addListener({
                        if (live.get()) try {
                            val provider = camera.get()
                            val selector = if (provider.hasCamera(CameraSelector.DEFAULT_BACK_CAMERA)) {
                                CameraSelector.DEFAULT_BACK_CAMERA
                            } else {
                                CameraSelector.DEFAULT_FRONT_CAMERA
                            }
                            provider.bindToLifecycle(lifecycle, selector, preview, analysis)
                        } catch (_: Exception) { failed = true }
                    }, executor)
                    onDispose {
                        live.set(false)
                        view.previewStreamState.removeObserver(streamObserver)
                        analysis.clearAnalyzer()
                        if (camera.isDone) runCatching { camera.get().unbind(preview, analysis) }
                        detector.close()
                    }
                }
                Text(
                    if (streaming) "Align the QR inside the frame" else "Starting camera…",
                    color = Color(0xFFF4F1E5),
                    modifier = Modifier.align(Alignment.BottomCenter).background(Color(0xDD0B1918)).padding(6.dp),
                )
            }
        }
        Canvas(Modifier.fillMaxSize()) {
            val cornerColor = if (failed || !permitted) Color(0xFF6E8F65) else Color(0xFFC5F278)
            val arm = 15.dp.toPx()
            val thickness = 2.dp.toPx()
            val xs = listOf(size.width * .14f, size.width * .86f)
            val ys = listOf(size.height * .19f, size.height * .81f)
            xs.forEachIndexed { x, left ->
                ys.forEachIndexed { y, top ->
                    drawLine(cornerColor, Offset(left, top), Offset(left + if (x == 0) arm else -arm, top), thickness)
                    drawLine(cornerColor, Offset(left, top), Offset(left, top + if (y == 0) arm else -arm), thickness)
                }
            }
        }
    }
}
