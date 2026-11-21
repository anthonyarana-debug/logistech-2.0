# Vista previa del rediseño de Semana 16

La rama `codex/semana16-industrial-precision` parte de `97cbc0c` y adapta las decisiones de marca y movimiento reducido del [PR #1](https://github.com/anthonyarana-debug/logistech-2.0/pull/1).

El frontend de la vista previa usa `http://127.0.0.1:5176/` y el backend de ensayo escucha en `127.0.0.1:8016`. La demo del inicio funciona sin cuenta. Para el panel, iniciar sesión desde **Sign in** con una cuenta del ensayo. El operador puede identificar y recibir cajas de su empresa. El superadministrador puede cambiar el ámbito del panel.

Con el backend de ensayo y PostgreSQL iniciados, arrancar Vite desde la raíz:

```powershell
$env:API_PROXY_TARGET='http://127.0.0.1:8016'
npm --prefix frontend ci
npm --prefix frontend run dev -- --port 5176
```

En un backend local nuevo, ejecutar las migraciones y crear datos sintéticos con `python manage.py create_demo --namespace design16 --scenario warehouse --output /tmp/design16.json`. Conservar las credenciales de ensayo en el entorno local. El visor web pide permiso al abrir la cámara y utiliza un lector de QR alternativo cuando el navegador carece de `BarcodeDetector`. El [APK de ensayo](../mobile/android/README.md) se conecta a la misma API mediante `adb reverse` en el emulador.

## Imágenes originales

ImageGen produjo dos fotografías de producto para la demo. Se codificaron como WebP. El escaneo público enfoca la etiqueta de forma animada sobre la fotografía con GSAP. ScrollTrigger sincroniza la secuencia de identificación, recepción e historial con el desplazamiento. La composición se mantiene disponible como imagen y texto con movimiento reducido.

| Archivo | Caja |
|---|---|
| `frontend/src/assets/trace-carton.webp` y `trace-carton-mobile.webp` | CJ-0168, Callao |
| `frontend/src/assets/trace-carton-ate.webp` | CJ-0247, Ate |

**Prompt Callao.** Original editorial product photography for LogisTech 2.0 Industrial Precision, landscape 3:2. One large realistic sealed unbranded warm kraft corrugated shipping carton sits heavily on an almost-black petroleum green warehouse conveyor. View from the front and slightly above, three-quarter profile, front face mostly square to camera suitable for a track label. Locate carton center-right, generously zoomed tallest object, carton fills about 75% height. Dark petroleum warehouse backdrop with subtle deep teal light, layered indistinct vertical shelving and edge shadows in the far background only. Controlled sharp warm top-left key, soft cool rim light, clearly visible cardboard fibers, taped seams. A small, slightly imperfect off-white printed adhesive warehouse label on its front face with a dense graphic QR-like mark at left, word LOGISTECH at right, reference CJ-0168 and tiny warehouse barcode below, no other branding. Camera waist high, crisp editorial contrast and still life photography, no people, no watermarks, no unrelated objects, no graphic overlay, no typography except the physical label.

**Prompt Ate.** Original realistic industrial editorial photography for a dark petroleum green logistics product interactive hero. Landscape 3:2. Close three-quarter centered product photo of exactly one low, wide, sealed natural kraft corrugated shipping carton on a dark warehouse conveyor. Dark desaturated petroleum-teal background with warehouse shelving receding in shadow, warm key light from top left and cool green rim light. The carton fills center-right 75% height. Off-white printed adhesive logistics label on the front middle-right face clearly says LOGISTECH and CJ-0247, with a graphic QR pattern and a black barcode nearby. Additional small tape marking SEALED GOODS on the top edge. Deep greens and brown kraft, tactile cardboard fibers. No people, no graphics outside the physical label, no watermarks, no brand or text other than specified.

[Nota técnica y resultados](INFORME_REDISENO_SEMANA_16.md)
