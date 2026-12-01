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

## Segunda revisión del Home

La vista previa conserva el login en `/login`. **Try the demo** lleva al selector de sucursal y pone el foco en la opción activa. **How it works** lleva al recorrido en la misma página. **Inspect shipping label** abre un diálogo centrado con un QR de muestra que codifica el ID visible. Los botones de giro y cierre funcionan con teclado. Al confirmar se muestra el ID recibido junto al botón, y **See it in history** abre el evento de la demo. Ambos sitios de la simulación, Callao y Ate, usan datos ficticios locales al navegador.

Se tomó como referencia la jerarquía editorial de [EPIC](https://www.epic.net/en/) y el movimiento que responde a controles de [Rive](https://rive.app/), a partir de la [selección de Koncepto](https://koncep.to/blog/7-sitios-web-interactivos-de-animacion). Se mantuvieron los controles de desplazamiento nativos, considerando el análisis de sincronización del [foro de GSAP](https://gsap.com/community/forums/topic/25034-scrolltrigger-pinning-in-different-scroller-than-body/). La implementación usa GSAP para el escaneo, el sello y la entrada del evento, y transformaciones CSS para orientar la etiqueta.

Claude revisó cinco capturas y señaló el rótulo superpuesto al ID de Ate, la escasa visibilidad de la etiqueta de demo y la confirmación móvil fuera de pantalla. También señaló que el inspector necesitaba centrado y QR. La revisión aplicó esos cambios y ajustó las señales de navegación.

**How it works** lleva a un recorrido con una caja tridimensional sobre un transportador, desarrollada en Three.js. El modelo gira, pasa por el escáner y se desplaza entre las tres estaciones con el mismo ID de la sucursal elegida en el Home. La sección admite tanto desplazamiento natural como botones **Identify**, **Receive** y **Trace**. La escena se importa de forma diferida en escritorio cuando se acerca a la vista. En móvil, con movimiento reducido o si WebGL no está disponible, el mismo recorrido usa la fotografía y los estados de texto.

| Archivo | Escena generada |
|---|---|
| `terminal-callao.webp` y `terminal-callao-small.webp` | Caja CJ-0168 en un muelle, con sensores y cinta de embalaje |
| `terminal-ate.webp` y `terminal-ate-small.webp` | Caja CJ-0247 en un almacén, con conservas selladas |

**Prompt común.** Original high-end cinematic still for LogisTech website high contrast night industrial logistics, near-black green petroleum black, realistic tactile corrugated kraft boxes, restrained lime #C5F278 lighting, 16:9 edge to edge, dark quiet negative spaces leftmost and rightmost 22 percent for future interface overlays, visually striking editorial photography not graphic or UI, no watermarks no external logos. Center subject visible in central 52 percent, strong dimensionality. No floating interface. A large legible white shipping label reads LOGISTECH on first line and

**Callao.** CJ-0168 on second line. Callao port outbound dock, crate centered on angled metal conveyor viewed from low three-quarter perspective, dark ocean freight dock in background, one open box reveals black industrial temperature sensors and clean amber packing tape rolls, narrow diagonal lime scan light hits the shipping label, sparks of wet reflected light across the metal, dark atmospheric depth and confident photographic art direction.

**Ate.** CJ-0247 on second line. Ate indoor distribution warehouse. Main central corrugated case carries orderly silver sealed food cans with dark green blank bands, a second smaller closed carton sits behind it, warm tungsten practical lights from racks contrast with a narrow lime-green accent. Photograph from slightly above, geometric industrial perspective, textured metal, optical depth, intentional overall composition, highly dimensional centered products.
