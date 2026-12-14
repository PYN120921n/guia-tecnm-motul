# Supuestos y decisiones tomadas sin preguntar

Regla del proyecto: si algo es ambiguo se asume y se anota aquí. Corrige lo que no sea cierto y avísalo en el siguiente sprint.

| # | Supuesto | Dónde impacta |
|---|---|---|
| S-01 | Sprint N = Fase N−1 de la especificación (Sprint 1 = Fase 0). | Plan |
| S-02 | Dependencias fijas con ≥ 14 días de publicadas. TypeScript 6.0.3 (no 7.x) porque `typescript-eslint`/`eslint-config-next` exigen `<6.1`; ESLint 9 (no 10); Node ≥ 22.12 (Vitest 5). | `package.json` |
| S-03 | `package-lock.json` creado con npm 12 (lockfileVersion 3); npm 10 de Node 22 lo instala igual. | Instalación |
| S-04 | Versionado del mapa por **copia de filas** (no JSON): referencias reales, búsqueda SQL sobre lo publicado, historial consultable. | ADR 0002 |
| S-05 | El punto de salida `ENTRADA` mira al **norte (0°)**: el CSV no trae orientación; el visitante entra por el acceso sur. | `puntos_salida` |
| S-06 | Misión, visión y lemas (de `Mision.pde`) se siembran como EJEMPLO hasta confirmarlos con la institución. | `textos` |
| S-07 | Los docentes no se ofrecen en el buscador (como el original); activable con el ajuste `busqueda.incluir_profesores`. | Búsqueda |
| S-08 | Mapeo a Three.js: (x, y, z) → (x, z, y). | ADR 0003 |
| S-09 | Todo el grafo original es de planta baja, `accesible = true`, `techada = false`; el CSV no distingue escaleras, rampas ni techos. | `grafo_*` |
| S-10 | `orden` conserva el orden global del CSV: lo usa el BSP (reparto de aulas) y el desempate de la búsqueda. | `espacios.orden` |
| S-11 | `carreras` no trae columna `ejemplo` en el CSV → `ejemplo = false`. Los sinónimos salen de `Datos.alternativas()` (estaban en el código). | Seed |
| S-12 | No hay POIs en el original; no se inventan. «Baños» se resuelve con espacios de tipo Sanitarios hasta que el Sprint 5 permita colocar POIs. | `pois` |
| S-13 | Búsqueda aproximada: similitud de trigramas (algoritmo de `pg_trgm.similarity`) **palabra por palabra**, umbral 0.5, puntaje 3.5 × promedio. Es una decisión propia (el original no tolera errores). Puntajes redondeados a 6 decimales. | Búsqueda |
| S-14 | Analítica: sin IP ni usuario; `sesion_efimera` opcional; retención 365 días (ajustable). El término de búsqueda se guarda recortado a 80 caracteres. | Privacidad |
| S-15 | Rutas compartidas: código de 8 caracteres (31 símbolos sin 0/O/1/I/L), vigencia 24 h, 20 por hora por IP (hash con sal). | `rutas_compartidas` |
| S-16 | Los administradores deben tener MFA (aal2) para escribir, salvo `seguridad.exigir_mfa = false`. Las pruebas firman JWT HS256 con el secreto del entorno. | RLS |
| S-17 | `comandos_kiosco` y `avisos` vigentes son legibles por anónimos (no sensibles) para que los kioscos reciban Realtime sin sesión. | RLS |
| S-18 | Buckets `planos` y `medios` públicos; ruta `<campus_id>/<archivo>`; nombres no adivinables. PDF se rasteriza en el navegador antes de subir. | Storage |
| S-19 | `croquis_sin_simbologia.png` (1733×800) no coincide con `croquis.jpg` (1600×838); se toma 1600×838 como base. | Coordenadas |
| S-20 | Lato se sirve con `@fontsource/lato` (autoalojada), no con Google Fonts, para que los kioscos funcionen sin conexión. | UI |
| S-21 | Idioma: español sin prefijo y `/en` en inglés; el navegador con `Accept-Language: en` se redirige a `/en` (los kioscos fijarán el idioma por configuración). | i18n |
| S-22 | Zona horaria del campus: `America/Merida`. | `campus` |
| S-23 | Ajustes de kiosco por defecto: inactividad 90 s, «¿Sigues ahí?» 15 s, recarga programada 03:30. Son propuestas. | `ajustes` |
| S-24 | Sólo el superadmin escribe `ajustes` (incluye seguridad); los editores no. | RLS |
| S-25 | `supabase/config.toml` es mínimo; el signup abierto está desactivado (las cuentas se invitan en el Sprint 5). | Auth |
| S-26 | La base de datos y su documentación usan español sin acentos en identificadores; los textos visibles sí llevan acentos. | Convenciones |
| S-27 | Paleta de la interfaz derivada del logo del TecNM Motul: dorado de marca `#9C7814` (logo), dorado de acción `#D6AE3A`, carbón cálido `#221E14` y marfil `#FAF6EA`; verde/rojo/azul solo para estados. Sustituye a la paleta turquesa/coral de las fotos (decisión del usuario). | UI |
| S-28 | Los colores de categoría (chips, buscador) se oscurecieron para cumplir contraste AA con texto blanco. | UI |
| S-29 | El tipo de una zona plana se deduce de `tipo` y `nombre` del edificio (básquetbol, cancha deportiva, estacionamiento, plaza, jardín); el administrador crea zonas nuevas sin tocar código. El color de la cancha es el `color` del edificio (en las fotos: azul y terracota). | Escena |
| S-30 | Sin Supabase la guía lee `public/mapa-demo.json` (generado con `npm run datos:snapshot`). Con Supabase lee `mapa_publicado()`; si falla, cae al mapa local. | Datos |
| S-31 | Lo que el administrador publica sin Supabase se guarda en `data/runtime/mapa.json` (no va a git). En hosting de solo lectura (Vercel) hay que usar Supabase con `SUPABASE_SERVICE_ROLE_KEY` o exportar el JSON y colocarlo en `public/mapa-demo.json`. | Admin |
| S-32 | Acceso del administrador provisional: contraseña única `ADMIN_PASSWORD` + cookie HMAC de 8 h (8 intentos / 10 min por IP). Sin contraseña: abierto en desarrollo y DESHABILITADO en producción. Sustituir por Supabase Auth con MFA (S-16) en el Sprint 5. | Admin |
| S-33 | El croquis subido solo se usa en el navegador del administrador (fondo, varita, detección); no se publica. La guía genera su plano 2D (minimapa y «Croquis plano») a partir de los datos vectoriales. | Admin |
| S-34 | Publicar repara antes lo que impediría validar: puerta de cada edificio y zona con su nodo conectado, nodos sueltos, grafo en pedazos, entrada, costos y zonas. | Admin |
| S-35 | Los caminos del suelo se dibujan con las aristas del grafo (`mapa.estilo.caminos_desde_grafo`), salvo el mapa original, que conserva su capa `caminos.webp`. Se guarda como texto versionado `mapa.estilo`. | Escena |
| S-36 | Poncho: el GLB (`public/poncho/felinos_rigged.glb`, 26 huesos, sin animaciones, pose en T) se anima por código; escala 26 u de alto; respaldo con el sprite PNG si el GLB no carga. Velocidad 140 u/s como el original. | Poncho |
| S-37 | Los textos del administrador están solo en español (el inglés cae al español por la fusión de mensajes). | i18n |
