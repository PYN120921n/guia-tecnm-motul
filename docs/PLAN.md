# Plan del proyecto · Guía interactiva 3D del ITS Motul

Réplica mejorada y profesional de la guía hecha en Processing 4: app de exposición para kioscos táctiles del
TecNM Campus Motul y, a la vez, web pública que funciona bien en celular. Conserva identidad, paleta, funciones y
lógica de rutas del original.

**Sprints = fases de la especificación** (`docs/ESPECIFICACION.md`): Sprint 1 = Fase 0, Sprint 2 = Fase 1, … Sprint 7 = Fase 6.

| Sprint | Fase | Entregable | Estado |
|---|---|---|---|
| 1 | 0 · Cimientos | Plan, esquema SQL + RLS, seed desde los CSV, CI, pruebas, módulos de datos y búsqueda | **Hecho** |
| 2 | 1 · Réplica fiel | Escena, cámara, picking, interior, buscador y panel | **En curso**: lógica y pruebas hechas; falta render e interfaz (ver `docs/AVANCE_SPRINT_2.md`) |
| 3 | 2 · Rutas y mascota | Rutas, Poncho con GLB, HUD completo y portada | Pendiente |
| 4 | 3 · Salidas y QR | Puntos de salida, letreros QR, QR de ruta, página móvil, navegación en vivo | Pendiente |
| 5 | 4 · Administración | Planos, calibración, editores, publicar y Realtime | Pendiente |
| 6 | 5 · Kiosco | Modo kiosco, atracción, offline, monitoreo y control remoto | Pendiente |
| 7 | 6 · Calidad | Accesibilidad, idiomas, analítica, emergencia, rendimiento, pruebas y documentación | Pendiente |

## 1. Qué se estudió del original

`model.zip` → `ITSM_Guia3D/` (11 pestañas `.pde` ≈ 3 300 líneas), `data/` (CSV, croquis, 15 poses PNG, `poncho3d.bin`),
`felinos_rigged.glb` (mascota), FBX/OBJ de origen y `CAMBIOS_INTEGRACION.txt`.

### Pestañas de Processing → módulos

| Processing | Módulo | Sprint | Notas verificadas |
|---|---|---|---|
| `Config.pde` | `modules/config` | 1 | Constantes y paleta portadas tal cual (MAPA 1600×838, PISO_ALTO 22, VEL_PASEO 140, FOV 42°…). |
| `Datos.pde` | `modules/datos` | 1 | CSV → modelo, `normalizar`, `alternativas`, `buscar` (puntuación exacta), BSP de aulas, geometría. Portado y probado. |
| `Mision.pde` | `modules/mision` | 1 | Textos sembrados como EJEMPLO (redacción del proyecto original, sin confirmar). |
| `Camara.pde` | `modules/camara` | 2 | Órbita suavizada; pitch 9°–88°, distancia 90–5200, FOV 42°. |
| `Escena.pde` | `modules/escena` | 2 | Mesa, suelo procedural, extrusión de polígonos (orientación por área con signo), árboles, picking, interior. |
| `Panel.pde` | `modules/panel` | 2 | Panel por tipo; Escaparate tecnológico (ISC). |
| `UI.pde` | `modules/ui` | 2–3 | Buscador y filtros (S2); portada, barras, minimapa, ayuda, «Acerca» (S3). |
| `Ruta.pde` | `modules/ruta` | 3 | Dijkstra, Chaikin ×2, remuestreo a 4 u, Douglas-Peucker tol. 15, 75 m/min. |
| `Poncho3D.pde` | `modules/poncho` | 3 | 26 huesos; animación procedural por hueso. Ver §4. |
| `Dialogo.pde` | `modules/dialogo` | 3 | Globo de ~4.5 s. |
| `ITSM_Guia3D.pde` | stores Zustand en `escena`/`ui` | 2–3 | Estado global, selección, entrada, recorrido. |

Módulos nuevos: `kiosco`, `qr`, `planos`, `admin`, `realtime`, `analitica`, `emergencia`. Cada carpeta de
`src/modules/` tiene un `README.md` con su responsabilidad y sprint.

### Datos del original (importados con 0 hallazgos)

20 edificios (19 marcados EJEMPLO; solo el A es real) · 121 espacios (6 EJEMPLO) · 28 personal (8 EJEMPLO) ·
5 carreras (16 lugares de recorrido) · 6 extraescolares (5 EJEMPLO) · 234 nodos y 290 aristas (un solo componente
conexo; 20 puertas, 19 accesos, 1 entrada) · 178 árboles · 28 sinónimos (estaban fijos en el código).

## 2. Arquitectura

```
Navegador / kiosco (Next.js App Router, React 19, Tailwind 4)
  ├─ modules/*  lógica pura en TypeScript (grafo, búsqueda, BSP, calibración…) + componentes R3F
  ├─ Zustand (estado de escena/UI) · TanStack Query (datos) · next-intl (es/en) · Serwist (PWA, S6)
  └─ lee UN snapshot JSON: rpc mapa_publicado(slug)  ──►  caché offline por versión
Servidor Next (route handlers)  ── service_role ──►  rutas compartidas, analítica, comentarios, latidos (con límite de tasa)
Supabase: Postgres + RLS · Auth (MFA) · Storage (planos, medios) · Realtime (campus, avisos, comandos, kioscos)
```

* **Un solo lenguaje**: TypeScript en front, back, scripts y seeds; SQL solo en `supabase/migrations`
  (única excepción documentada: `tools/emulador-supabase`, arnés de pruebas sin Docker).
* **Multi-campus** desde el esquema (`campus_id` en todo).
* **Lectura**: el público descarga un único JSON versionado (`mapa_publicado`) → cacheable por versión y funciona sin conexión.
* **Escritura anónima**: nunca directa; pasa por route handlers del servidor que validan con Zod y aplican límite de tasa (ADR 0004).

## 3. Datos, versiones y seguridad (ADR 0002 y 0004)

* **Versionado por copia**: cada campus tiene un único *borrador*; `publicar_mapa()` lo vuelve inmutable, archiva la anterior y
  clona un borrador nuevo. `restaurar_version()` publica una copia de una versión previa (reversión en un clic). La huella
  (`md5` del contenido) evita publicar sin cambios. Las tablas versionadas están listadas en `tablas_versionadas()` y una
  prueba garantiza que ninguna se quede fuera.
* **RLS en las 28 tablas** (100 políticas, ver `docs/DICCIONARIO_DATOS.md`): lectura pública solo de la versión publicada;
  escritura por rol (superadmin, editor_mapas, editor_contenido, solo_lectura) solo sobre el borrador y con MFA (aal2).
  Un editor de contenido no puede tocar geometría (trigger). Las funciones internas no son ejecutables por el público.
* **Privacidad**: analítica anónima (sin IP, usuario ni cookies de seguimiento; `sesion_efimera` jamás se guarda),
  rutas compartidas sin datos personales y con expiración, retención configurable, auditoría solo de acciones de usuarios.
  El aviso de privacidad conforme a la LFPDPPP se redacta en el Sprint 7 (debe revisarlo quien represente a la institución).

## 4. Coordenadas, mascota y activos

* **Coordenadas únicas**: 1 unidad = 1 px del croquis base (1600×838) ≈ 0.25 m; x = este, y = sur, z = arriba (ADR 0003).
  Procesamiento usa un sistema zurdo (este, sur, arriba). En Three.js (derecho, y arriba) se usa **(x, z, y)**:
  este→x, arriba→y, sur→z. Todo plano subido se calibra a este sistema con una transformación afín (2–3 puntos).
* **Poncho (GLB → Three)**: el `poncho3d.bin` de Processing es el GLB decimado y reescalado: `bin = s·(x_glb, z_glb, y_glb)` con
  `s = 1/0.804`; es decir, intercambia dos ejes (reflexión). Para portar `Poncho3D.pde`: las rotaciones por hueso
  `T·Rz·Ry·Rx` del original equivalen en Three a **Euler 'YZX' con ángulos (x: −rx, y: −rz, z: −ry)**. *Derivado en el
  Sprint 1; validar visualmente con la pose de brazos relajados (L_ARM RY = +58°) al inicio del Sprint 3.*
  El orden de los 26 huesos del GLB coincide con los índices `B_*` del original (Hips, Spine, Spine1, Spine2, Neck, Head, hombros/brazos/antebrazos/manos,
  piernas/pies/puntas, Tail1–4).
* **Pipeline de activos** (Sprint 2–3, `@gltf-transform/cli` en un script TypeScript):
  GLB original 28 448 vértices / 38 605 triángulos / 6.1 MB (Color 2 MB, Normal 0.7 MB, MetalRough 1.4 MB, sin compresión).
  Objetivo: `poncho.kiosco.glb` ≈ 1.5 MB y `poncho.movil.glb` (≈ 9 000 vértices, texturas 512–1024) ≈ 0.5 MB, con Meshopt y WebP/KTX2.
  Los 15 sprites PNG (260×350) quedan como respaldo 2D.
* **Croquis**: base oficial `croquis.jpg` 1600×838. `croquis_sin_simbologia.png` (1733×800) **no coincide** en proporción: se
  recalibra con el sistema de planos (Sprint 5); hasta entonces no se usa como fuente de coordenadas.

## 5. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Serwist (PWA) y Turbopack (Next 16 lo usa por defecto) | Spike al inicio del Sprint 6: `@serwist/turbopack` o `next build --webpack`; decisión en un ADR. |
| Peso/rendimiento del GLB y del suelo (caminos 3200×1676) | Pipeline de activos con Meshopt/WebP; instancing de árboles; LOD móvil; medir FPS en kiosco real (meta 60 fps) y móvil (30 fps). |
| WebGL ausente o lento en el equipo del kiosco | Modo 2D automático (SVG/Canvas) y calidad adaptable (Sprint 6). |
| Varios contextos WebGL (retratos de Poncho en HUD) | Un solo `Canvas` y `<View>` de drei para retratos. |
| Realtime con RLS para kioscos anónimos | `comandos_kiosco` y `avisos` legibles por anónimos (no sensibles); alternativa: canales Broadcast privados (decidir en Sprint 6). |
| GPS en interiores / precisión | Georreferencia calibrada en admin; botón «ajustar mi ubicación»; modo manual siempre disponible. |
| Dos buscadores (SQL y TS) pueden divergir | Prueba de equivalencia (23 consultas) compara orden y puntajes. |
| `NEXT_PUBLIC_*` se incrusta en el build | Un build por entorno (dev/staging/prod); documentado en README. |
| Dependencias nuevas (supply chain) | Versiones fijas con ≥ 14 días de antigüedad; `npm ci`; Dependabot recomendado. |
| CLI de Supabase y GitHub Actions no se ejecutaron en la generación (sin Docker) | Verificar en el primer `npm run db:start` y primer push; ver §7. |

## 6. Calidad

* **Pirámide**: Vitest (lógica pura, 49 pruebas) → pruebas de base de datos con supabase-js (72, RLS/versiones/búsqueda/rutas) → Playwright (10 pruebas de humo, escritorio y celular).
  Regresión visual y flujos táctiles completos llegan con la escena (Sprints 2–7).
* **Metas**: primera pantalla < 3 s; 60 fps en kiosco; 30 fps en celulares de gama media; Lighthouse CI (Sprint 7).
* **CI** (`.github/workflows/ci.yml`): `calidad` (datos, lint, tipos, pruebas, build) y `base-de-datos` (Supabase local, seed, pruebas de BD, build, e2e).

## 7. Verificación del Sprint 1 (honesta)

Ejecutado en el entorno de generación (Ubuntu, Node 22.23, npm 12): `datos:verificar`, `lint` (0 avisos), `typecheck` (TypeScript 6.0.3),
`test` (49), `build` (Next 16.4.6), pruebas de BD (72) y e2e (10). Las pruebas de BD corrieron sobre **PostgreSQL 16.15 + PostgREST 16.6
emulando Supabase** (`tools/emulador-supabase`): migraciones, RLS, funciones y el seed con supabase-js real. **No se ejecutó**: Supabase CLI
(`start`, `db reset`, `gen types`), GoTrue/Storage/Realtime reales, el workflow de GitHub Actions, despliegue en Vercel ni Windows/macOS.
Los tipos (`database.types.ts`) se generaron con el generador oficial (`@supabase/postgrest-typegen`) contra ese Postgres; vuelve a generarlos con `npm run db:types`.
