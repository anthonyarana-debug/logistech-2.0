# Rediseño y validación de LogisTech 2.0

**Nota técnica de Semana 16**\
Desarrollo de Soluciones en la Nube · TECSUP\
21 de noviembre de 2026

## Alcance y método

El rediseño se construyó desde el commit `97cbc0c807a7844788bede256cda00bc02de76f7` de Semana 16. Se adaptaron del PR #1 la eliminación de créditos de la interfaz y el tratamiento de movimiento reducido. Se preservaron las rutas de operación y el diseño de la base PostgreSQL. Los ensayos usaron una base local separada y cuentas sintéticas. Esta nota complementa los resultados de carga y el Anexo D.

## Cambios de esta entrega

La landing presenta una mesa de escaneo junto a una fotografía de la caja y un panel de operaciones. Callao muestra sensores y cintas de embalaje en la caja `CJ-0168`. Ate muestra conservas selladas en `CJ-0247`. El visitante puede escanear o buscar por ID, confirmar una recepción y abrir su evento. La demo utiliza estado local. GSAP coordina enfoque, barrido y aparición del evento. El movimiento reducido conserva las acciones y evita desplazamientos animados. [Referencia de interfaz v0](https://v0.app/) · [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/)

**Figura 1**\
*Primera pantalla después de confirmar el arribo de la caja de Ate.*\
![Caja de Ate y confirmación en el historial de la demo](../output/semana16-redesign/hero-after.png)

El panel global consulta PostgreSQL para mostrar cajas por estado, recepciones por día y sucursal y eventos recientes. Admite filtros de compañía y sucursal y muestra cuándo se consultaron los datos. El historial representa eventos de cajas, incluidas recepciones. El indicador de última actividad utiliza la hora de consulta y la hora de cada evento. [Contrato de API](ENDPOINTS.md)

**Figura 2**\
*Panel global con los registros de la base de ensayo.*\
![Panel global con totales, series de recepción y eventos](../output/semana16-redesign/dashboard-after.png)

El acceso mediante Google de la propuesta original cambió a correo y contraseña gestionados por LogisTech. Esta opción permite administrar la asignación a empresa y los permisos desde el sistema actual. La interfaz se presenta en inglés. Las claves históricas del JSON de salud se conservan para que los monitores actuales puedan seguir interpretándolo.

## Resultados de verificación

**Tabla 1**\
*Alcance de las pruebas del rediseño.*

| Área | Evidencia |
|---|---|
| Backend | 334 pruebas con PostgreSQL, Ruff y sin nuevas migraciones. |
| Frontend | 15 pruebas unitarias, ESLint y compilación Vite. |
| Demo pública | Escritorio con movimiento, móvil con teclado y movimiento reducido, recuperación de ID incorrecto y detalle de la recepción. |
| Cámara web | QR generado por la API leído desde una fuente de video sintética mediante el lector alternativo. |
| Operación web | Tres pruebas de regresión de trazabilidad, recepción e historial. Diez rutas revisadas a 1440 y 390 px. |
| Android | Compilación, instalación, inicio de sesión e identificación por ID interno en emulador. La recepción llegó a PostgreSQL local y apareció en el historial web con el mismo ID y el mismo UUID de recepción. |

El flujo Android registró la caja `CJ-4D70E2DD552D4D95816BBF5973255114` en Callao. Se contrastaron la confirmación del emulador, el evento persistido y la fila de historial web. El visor abrió y ofreció ingreso por ID cuando CameraX no obtuvo video del emulador. Se verificaron la autenticación y la recepción por ID. Android ejecutó la aplicación en modo de compatibilidad para páginas de 16 KB. Queda pendiente la lectura óptica con un teléfono físico. [Confirmación Android](../output/semana16-redesign/android-received.png) · [Historial web](../output/semana16-redesign/android-receipt-web-history.png) · [Registro de verificación](../output/semana16-redesign/android-receipt-proof.json)

## Conclusiones

1. La demo pública permite seguir el mismo ID desde el escaneo hasta el evento sin iniciar sesión.
2. Los indicadores globales reflejan registros de PostgreSQL en el ámbito seleccionado y muestran la hora de consulta.
3. El visor web mantiene la alternativa por ID y resolvió un QR generado por el backend mediante una fuente de video de ensayo.
4. La recepción registrada desde Android mediante el ID interno apareció en el historial web y conservó el identificador de caja.
5. Los resultados de esta nota corresponden al ensayo local. La aceptación en teléfono físico y la publicación de esta rama se evalúan por separado.
