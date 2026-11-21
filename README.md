# LogisTech 2.0

**Semana 16.** El sitio está operativo en [AWS Lightsail](https://logistech.stackpe.online/).
La [puesta al día de Semana 16](docs/SEMANA_16_ESTADO.md) reúne las pruebas de carga
en AWS, el cierre de la ventana de carga, la comparación local de CPU y el estado
de recuperación, CI y Android.

La vista previa de Industrial Precision se describe en la [guía del rediseño](docs/REDISENO_SEMANA_16.md). Incluye la demo del hero, el panel global, el visor de cámara y el cliente Android de operaciones.

## F7 — antecedentes de la preparación AWS y el ensayo HTTPS local

El ensayo inicial preparó **https://logistech.stackpe.online** para DNS en Porkbun,
React compilado, Caddy, Gunicorn y PostgreSQL privado con TLS. Se trabajó en
`codex/fase-7-despliegue` desde el commit F6 B2 `118eed3`. Los hallazgos
residuales de las imágenes siguen documentados.

[Informe y pruebas](docs/INFORME_FASE_7.md), [guía AWS](docs/AWS_F7_GUIA.md),
[presupuesto Free Plan](docs/PRESUPUESTO_AWS_F7.md), [DNS/TLS](docs/DNS_TLS_F7.md),
[seguridad](docs/CHECKLIST_SEGURIDAD_F7.md) y [backup](docs/BACKUP_RECUPERACION_F7.md).
`python scripts/verify_f7.py` verifica el ensayo ya instalado, sin crear recursos.
Consultar el [estado actual de AWS](docs/SEMANA_16_ESTADO.md) antes de desplegar otra versión.

## F6, Bloque 2 — QR, recepción y trazabilidad

Implementación sobre codex/fase-6-administracion, conservando Bloque1. QR visible y
etiqueta imprimible, resolución manual/cámara con permiso, recepciones persistentes
con idempotencia y transacciones PostgreSQL, historial de solo lectura y contadores
reales. Estados previos conservados; no es todavía stock ni movimientos.

[Reglas](docs/REGLAS_RECEPCION.md), [contrato REST](docs/ENDPOINTS.md),
[compatibilidad Android](docs/ANDROID_COMPATIBILIDAD.md) e
[informe y resultados reales](docs/INFORME_FASE_6_BLOQUE_2.md).
Verificar con scripts/verify_f6_block2.py. La validación final usa logistech-f6-b2 y
compose.traceability-validation.yml, aislados en 127.0.0.1:5175/8002; la base de trabajo no se migra automáticamente. Cloud parcial.

Repositorio público: [anthonyarana-debug/logistech-2.0](https://github.com/anthonyarana-debug/logistech-2.0), main predeterminada y F0–F5 publicados. Ver [publicación verificada](docs/PUBLICACION_GITHUB.md), [auditoría previa](docs/AUDITORIA_GITHUB.md) e [instrucciones para otra computadora](docs/NUEVA_COMPUTADORA.md). Las credenciales, bases y volúmenes locales se recrean o transfieren por un canal privado separado, nunca por Git.

Adaptación local aprobada: aplicación en inglés por defecto y documentación académica consolidada. Ver [INFORME_ACADEMICO](docs/INFORME_ACADEMICO.md), [matriz de la guía](docs/MATRIZ_GUIA_PROFESOR.md), [API interna](docs/API_INTERNA.md), [internacionalización](docs/INTERNACIONALIZACION.md) y [cierre de adaptación](docs/INFORME_ADAPTACION.md). Estos cambios se conservaron en `codex/documentacion-internacionalizacion` y forman parte de la base de `codex/fase-6-administracion`; están respaldados en GitHub en `codex/respaldo-f6-bloque-2` (`118eed3`); `main` conserva la versión anterior.

Origen académico: Desarrollo de Soluciones en la Nube — TECSUP. **F6, bloque 1: administración operativa** se autorizó el 28 de octubre de 2026. Reutiliza Django/DRF, React, PostgreSQL e Industrial Precision. Los informes académicos y evidencias F0–F5 permanecen como antecedentes.

## Desarrollo F6

Rama `codex/fase-6-administracion`, basada en la internacionalización y documentación
locales, sin modificar `main`. [Alcance y evolución](docs/PLAN_FASE_6.md),
[contrato REST](docs/ENDPOINTS.md) y [cierre con resultados reales](docs/INFORME_FASE_6.md).
Empresas para SUPERADMIN; sucursales, productos y categorías por empresa; cuentas y
asignaciones autorizadas; paneles con recuentos reales por rol. Recepción, movimientos,
stock, escaneo y analítica histórica siguen pendientes.

Validación aislada (no reutilizar el proyecto/volumen de trabajo):

```powershell
docker compose -p logistech-f6 -f docker-compose.yml -f compose.validation.yml build
docker compose -p logistech-f6 -f docker-compose.yml -f compose.validation.yml up -d --wait db
docker compose -p logistech-f6 -f docker-compose.yml -f compose.validation.yml run --rm --no-deps backend python manage.py migrate --noinput
docker compose -p logistech-f6 -f docker-compose.yml -f compose.validation.yml up -d --wait
python scripts/verify_f6.py
```

Web de validación: `http://127.0.0.1:5174/`, API loopback 8001 y PostgreSQL privado.
La base principal no se migra automáticamente. Ver [pruebas](docs/PRUEBAS.md)
y [ruta cloud sin aprovisionamiento](docs/CLOUD_FASE_6.md). `docker compose ... stop`
conserva los datos; nunca usar `down -v` como rutina.

Documentación de evaluación: [INFORME_FASE_5](docs/INFORME_FASE_5.md), [CHECKLIST_SEMANA_11](docs/CHECKLIST_SEMANA_11.md), [GUIA_DEMOSTRACION](docs/GUIA_DEMOSTRACION.md), [REPORTE_RENDIMIENTO](docs/REPORTE_RENDIMIENTO.md) y [DESPLIEGUE](docs/DESPLIEGUE.md).

## Validación F5 reproducible

El Compose principal sigue en 5173/8000. Para no consumir sus ventanas ni mezclar datos, usar proyecto separado; no omitir `-p logistech-f5`:

```powershell
docker compose -p logistech-f5 -f docker-compose.yml -f compose.validation.yml up -d --build --wait db
docker compose -p logistech-f5 -f docker-compose.yml -f compose.validation.yml run --rm --no-deps backend python manage.py migrate --noinput
docker compose -p logistech-f5 -f docker-compose.yml -f compose.validation.yml up -d --build --wait --wait-timeout 120
docker compose -p logistech-f5 -f docker-compose.yml -f compose.validation.yml exec -T backend python manage.py create_demo --namespace f5-validacion --output /tmp/f5-demo.json
docker compose -p logistech-f5 -f docker-compose.yml -f compose.validation.yml cp backend:/tmp/f5-demo.json .env.f5-demo.json
```

Si namespace/archivo ya existe, conservarlo; no repetir creación ni sustituir claves. Restringir ACL como se explica en la demostración F4. Validación publica solo puertos temporales loopback 8001/5174, PostgreSQL permanece privado. Mantiene los límites reales; no reiniciarlo repetidamente para obtener resultados mejores.

E2E (nombres de evidencias F5, sin sobrescribir F1–F4):

```powershell
Set-Location frontend
$env:PW_BASE_URL='http://127.0.0.1:5174'
$env:PW_DEMO_FILE='../.env.f5-demo.json'
$env:PW_EVIDENCE_PREFIX='fase5'
$env:PW_REPORT='../docs/evidencias/local/fase5-e2e-final.json'
npm run test:e2e
Set-Location ..
python scripts/verificar_fase5.py
```

El verificador espera los reportes E2E inicial/final conservados localmente en esta sesión; si no existen en un checkout nuevo, registrar primero la ejecución final y omitir la inicial histórica ausente, según el script. No inventar una regresión inicial aprobada. E2E de expiración tarda unos seis minutos; registros/límites requieren esperar ventanas entre ejecuciones. Para nuevas series usar nombres nuevos, no sobrescribir los resultados ya versionados.

Carga solo después del humo, con servicios de validación saludables y sin otras suites intensivas:

```powershell
.venv/Scripts/python.exe -m venv .venv-load
.venv-load/Scripts/python.exe -m pip install -r load-requirements.txt
.venv-load/Scripts/python.exe load/run.py --scenario smoke
.venv-load/Scripts/python.exe load/run.py --scenario a-50
.venv-load/Scripts/python.exe load/run.py --scenario b-100
python scripts/resumir_carga_fase5.py
```

load-requirements.txt fija el generador **Windows/Python 3.13**, separado de Django. No instalarlo como requirements del backend. Un login HTTP por escenario; demás JWT de fixtures, sin aumentar TTL o cambiar seguridad. Datos/cuentas limitados a su namespace; cuentas retiradas al terminar y manifiestos privados eliminados. CSV iniciales con incidencia de cierre conservados; exportador corregido probado en humo posterior. Ver reporte para qué mide y qué no.

Al terminar: `docker compose -p logistech-f5 -f docker-compose.yml -f compose.validation.yml stop`. Conserva volumen/evidencia para revisión, cierra puertos temporales y no afecta la demo principal. No usar down -v. Ninguno de estos comandos crea infraestructura cloud.

## Iniciar localmente

La landing presenta las funciones actuales y futuras; `/app` requiere sesión. El superadmin selecciona ámbito; administradores y operadores quedan en su empresa. El operador consulta categorías y registra/edita cajas, sin eliminarlas. Los estados finales son inmutables. Productos/sucursales se seleccionan por nombres y SKU desde `/api/v1/references/`; no se introducen UUID manualmente.

### Demostración F4 y comprobaciones

Después del arranque, crear datos **solo en una base local académica** con un namespace nuevo:

```powershell
docker compose exec -T backend python manage.py create_demo --namespace mi-demo-f4 --output /tmp/logistech-demo.json
docker compose cp backend:/tmp/logistech-demo.json .env.demo.json
$demoOwner = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
icacls .env.demo.json /inheritance:r /grant:r "${demoOwner}:(F)"
```

El comando crea dos empresas rotuladas DEMO, seis categorías, seis productos, cuatro sucursales, doce cajas y cuatro usuarios: root, administrador, operador asignado y operador pendiente. Genera claves aleatorias, hashes reales y archivo exclusivo 0600 dentro de Linux; rechaza namespace/archivo existentes. La copia Windows recibe ACL del usuario con el comando anterior. Abrir `.env.demo.json` únicamente en un editor local para consultar las credenciales, nunca pegarlas en chats o capturas. Está excluido de Git. La ejecución de esta fase usó `f4-20261027`; los E2E posteriores añadieron registros de prueba identificables.

Pruebas con servicios saludables:

```powershell
python scripts/verificar_fase4.py
Set-Location frontend
npm ci
npx playwright install chromium
npm run test:unit
npm run test:e2e
```

E2E necesita `.env.demo.json`, usa PostgreSQL real y modifica exclusivamente esos datos demo; el registro público crea cuentas `e2e-...@example.test` sin empresa. No ejecutar contra producción. Respeta límites activos: el login puede esperar Retry-After; el registro permite tres intentos/hora/IP y refresh treinta/hora/IP. No repetir toda la suite dentro de esa ventana sin esperar. El caso de expiración dura unos seis minutos. No hay trazas, vídeos ni storageState con secretos; los informes de ejecución permanecen ignorados. Evidencias saneadas y capturas en `docs/evidencias/`; resultados y límites en [INFORME_FASE_4.md](docs/INFORME_FASE_4.md).

Requiere Docker Desktop con motor Linux y Compose. Desde la raíz:

```powershell
docker info --format '{{.OSType}} {{.ServerVersion}}'
python scripts/configurar_entorno.py
docker compose build
docker compose up -d --wait db
docker compose run --rm --no-deps backend python manage.py migrate --noinput
docker compose up -d --wait --wait-timeout 180
```

Si `.env` ya existe, el generador se niega a sobrescribirlo: conservarlo y continuar. Genera secretos aleatorios sin imprimirlos; `.env.example` tiene marcadores ficticios. No copiar esos marcadores como secretos reales. No publicar `.env` ni la salida de `docker compose config` sin `--quiet`, porque expande credenciales.

- [Plataforma web](http://127.0.0.1:5173), [acceso](http://127.0.0.1:5173/login) y [estado](http://127.0.0.1:5173/estado).
- [Readiness con PostgreSQL](http://127.0.0.1:8000/api/v1/health/) y [liveness](http://127.0.0.1:8000/api/v1/health/live/).
- API de autenticación: `/api/v1/auth/`; ver [ENDPOINTS.md](docs/ENDPOINTS.md).
- CRUD JWT: `/api/v1/categories/` y `/api/v1/boxes/`, con detalle por UUID; filtros, permisos y ejemplos en ENDPOINTS.
- [Admin restringido](http://127.0.0.1:8000/admin/): superadministrador creado mediante prompt seguro, nunca con credenciales fijas.

Solo web/API publican puertos, enlazados a 127.0.0.1. PostgreSQL no publica 5432 y usa red interna; procesos web sin root. Este Compose utiliza servidores de desarrollo y **no representa un despliegue de producción**.

Si Docker no responde: abrir Docker Desktop, habilitar Settings → General → Use the WSL 2 based engine y usar Linux containers. `docker desktop start`, `docker desktop status` y `wsl --status` ayudan al diagnóstico. Confirmar que docker info muestra `linux`, no solo la versión de la CLI. La habilitación de virtualización/WSL o un reinicio, si fueran necesarios, requieren intervención del usuario.

## Verificar Fase 3

```powershell
python scripts/verificar_fase3.py
```

Registra comandos/códigos/salidas en `docs/evidencias/fase3-verificacion.json`, sin contraseñas, tokens o cookies. Incluye PostgreSQL, migraciones, suite, lint/build y comprobaciones HTTP. El CRUD por HTTP real se prueba en servidor efímero con DB test_ separada; no crea inventario permanente. Los verificadores F1/F2 conservan su evidencia histórica.

Comprobaciones individuales:

```powershell
docker compose exec -T backend python manage.py check
docker compose exec -T backend python manage.py migrate --check
docker compose exec -T backend python manage.py makemigrations --check --dry-run
docker compose exec -T backend python -m pytest --ds=config.settings.testing -q -o cache_dir=/tmp/pytest-f3
docker compose exec -T frontend npm run lint
docker compose exec -T frontend npm run build
```

pytest crea una base PostgreSQL test_ desde cero y la elimina al terminar. No usar esta configuración contra producción. F1/F2 son reproducibles desde sus commits históricos; los verificadores actuales no sobrescriben sus reportes.

## Usuario y administración

`accounts.User` existe desde `accounts/0001_initial.py`, con `AUTH_USER_MODEL=accounts.User` configurado antes de migrar. No se creó auth_user; el check E001 previene habilitarlo por accidente. Los grupos/permisos de auth no conceden por sí solos acceso global de negocio.

```powershell
docker compose exec backend python manage.py createsuperuser
```

Introducir correo y contraseña directamente en el prompt. Solo SUPERADMIN activo con flags coherentes entra al Admin. Allí puede crear empresas/sucursales/productos mínimos y asignar empresa/rol a operadores. No enviar credenciales al chat. No se creó un superadministrador automáticamente.

Registro público: solo operador sin empresa; rechaza campos privilegiados. Access JWT dura 5 minutos y vive en memoria; refresh de un día en cookie HttpOnly, rotado y revocado al cerrar sesión. POST de autenticación exige CSRF; la web inicia con GET `/auth/csrf/` y restaura la sesión al recargar. Sin empresa, muestra asignación pendiente sin consultar inventarios.

## Entornos y versiones

Python 3.13.17 aislado; Django 5.2.18, DRF 3.16.1, Simple JWT 5.5.1, PyJWT 2.15.1 y psycopg 3.3.6; PostgreSQL 17.11. Node 24.19.0, React 19.3.1, Vite 8.3.5, Tailwind 4.3.3 y Router DOM 7.18.4. Dependencias directas/transitivas fijadas en requirements*.txt y package-lock.json; sin nuevas dependencias en F2.

Para lint Python fuera de Docker:

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements-dev.txt
.\.venv\Scripts\ruff.exe check --config backend/pyproject.toml backend scripts
```

Django local no carga .env automáticamente; Compose sí inyecta sus variables. Las pruebas con DB se ejecutan en Docker para evitar publicar PostgreSQL. Frontend: `npm ci`, `npm run lint` y `npm run build` desde frontend. Si se ejecuta Vite fuera del contenedor, definir `$env:API_PROXY_TARGET='http://127.0.0.1:8000'` antes de npm run dev; el proxy de Docker utiliza backend:8000. Ninguna variable VITE_ contiene secretos.

## Detener y reconstruir

`docker compose stop` conserva contenedores/volumen; `docker compose up -d --wait` vuelve a iniciarlos. Tras cambiar fuentes, reconstruir con `docker compose up -d --build --wait`. Aplicar explícitamente las nuevas migraciones antes de iniciar flujos que las necesiten; no hay migración automática oculta al arrancar. No usar `down -v` como rutina: destruye datos.

## Documentos y límites

- [Informe F3](docs/INFORME_FASE_3.md), [pruebas](docs/PRUEBAS.md), [base de datos](docs/BASE_DE_DATOS.md), [seguridad](docs/SEGURIDAD.md), [roles](docs/ROLES_PERMISOS.md) y [despliegue pendiente](docs/DESPLIEGUE.md).
- [Industrial Precision y brief Stitch](docs/DISENO_UI_UX.md): A como base con recursos oscuros de B, sin segundo tema. Los bocetos son antecedentes documentales; no rediseño implementado.
- [Plan](docs/PLAN.md), [matriz](docs/MATRIZ_ENTREGABLES.md), [decisiones](docs/DECISIONES_TECNICAS.md) y [diagrama actual editable](docs/MODELO_DATOS.mmd).

Para el estado de AWS, carga, recuperación y Android consultar el [informe de Semana 16](docs/SEMANA_16_ESTADO.md). El [plan F8](docs/PLAN_FASE_8.md) recoge los incrementos de movimientos, saldos por sucursal y reportes.
