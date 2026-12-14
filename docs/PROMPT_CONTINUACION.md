# Traspaso a otro chat · guía visible + administrador

## 1. Prompt para pegar en el chat nuevo
Adjunta el zip de este repositorio (`guia-3d-itsm-sprint-2-avance-v2.zip`), las **4 fotos de referencia** de la versión original (portada, vista general,
vista de perfil), el logo del TecNM Motul (`1796852584514_image.png`) y, si lo tienes, el croquis real del campus. Luego pega:

```text
Continuamos «Guía interactiva 3D del ITS Motul» (Next.js 16 + R3F + Supabase), réplica web de la guía en Processing 4.
Estado: la guía del visitante (portada, HUD, escena 3D, Poncho 3D animado, buscador, panel, rutas) y el administrador /admin
(editor 2D + vista 3D en vivo + croquis → edificios, varita, detección automática, reparar/validar/publicar) están ESCRITOS y compilan
(tsc, eslint y next build pasan), pero NUNCA se ejecutaron en un navegador ni se probaron contra Supabase.

Antes de programar: descomprime, lee LEEME.txt, docs/AVANCE_SPRINT_2.md (hecho / riesgos / falta), docs/SUPUESTOS.md (S-27…S-37),
docs/PLAN.md y docs/ESPECIFICACION.md. Línea base: npm ci → npm run dev → abre / y /admin.

Decisiones del usuario que NO se discuten: paleta basada en el logo del TecNM Motul (dorado #9C7814); conservar el modelo 3D de Poncho
(public/poncho/felinos_rigged.glb); el sistema debe verse como las fotos; el administrador debe poder modelar el mapa fácil y/o subir el croquis
y verlo en 3D rápido; UI/UX profesional. El usuario prueba él mismo: no escribas pruebas salvo que lo pida, pero compila (tsc, eslint, next build) antes de entregar.

Trabajo ahora, en este orden:
1) Ejecuta la app (Playwright con WebGL si hay navegador) y compárala con las fotos; corrige lo que falle o se vea distinto
   (poses de Poncho en src/modules/poncho/poses.ts, etiquetas, cámara por defecto, suelo, rendimiento).
2) Prueba el administrador con el croquis real: ajusta src/modules/admin/croquis.ts (detección, varita), la reparación automática y la publicación
   (archivo data/runtime/mapa.json y Supabase). Pasa los textos del administrador a i18n.
3) Pendientes: publicar el croquis para visitantes (opcional), Supabase Auth + MFA en lugar de ADMIN_PASSWORD, edición de carreras/personal/avisos,
   y después el plan de docs/PLAN.md (rutas compartidas con QR, accesibilidad, kioscos).
Reglas: autonomía total (supuestos en docs/SUPUESTOS.md), TypeScript, textos en i18n, no inventar datos oficiales (lo de muestra va como EJEMPLO),
dependencias fijas con ≥14 días, verificación honesta (di qué ejecutaste y qué no). Entrega zip con LEEME.txt y un nuevo prompt de continuación.
Si no cabe, termina lo que esté en curso y sigo con «continúa».
```

## 2. Mapa rápido del código
* `src/modules/escena` escena R3F (`componentes/`), selección, interior, texturas, zonas, caminos; `mundo.ts` (árboles, grafo, estilo).
* `src/modules/camara` cámara orbital pura + controlador de gestos. `src/modules/poncho` GLB, poses y componentes. `src/modules/ruta` Dijkstra, curvas, indicaciones, store.
* `src/modules/ui` HUD y stores (`componentes/GuiaApp.tsx` ensambla todo). `src/modules/panel` modelo del panel.
* `src/modules/admin` lógica del editor (`edicion.ts`, `croquis.ts`, `store.ts`, `dibujo.ts`) y `componentes/Editor.tsx`.
* `src/lib/mapa` carga/guardado del mapa; `src/lib/admin/sesion.ts`; `src/lib/supabase/publicar.ts`; `src/app/api/*`.
* `public/mapa-demo.json` (generado con `npm run datos:snapshot`), `public/poncho/*`, `data/runtime/` (mapa publicado sin Supabase).

## Anexo A · Línea base verificada del Sprint 1
* `npm run datos:verificar`, `lint`, `typecheck`, `test` (49), `build`: pasan. `test:db` (72) y `test:e2e` (10): pasan sobre el emulador
  (PostgreSQL 16 + PostgREST). **No verificado**: `supabase start/db reset/gen types`, GitHub Actions, Vercel (ver PLAN §7).
* Versiones fijas: Next 16.4.6, React 19.3.1, TypeScript 6.0.3, Tailwind 4.3.5, Zod 4.6.7, supabase-js 2.119.2, next-intl 4.15.3, Vitest 5.1.1, Playwright 1.65.1.
  Para este sprint hay que **añadir**: `three`, `@react-three/fiber`, `@react-three/drei`, `zustand`, `@tanstack/react-query` (elegir la última versión con ≥ 14 días y respetar
  `react >=19 <19.4` de R3F). `npm view <paquete> time --json` da las fechas.
* Datos en BD tras `npm run db:seed`: 20 edificios, 121 espacios, 28 personal, 5 carreras, 6 extraescolares, 234 nodos, 290 aristas, 178 árboles, 1 punto de salida (ENTRADA).
  Zonas planas (alto 0): `CDEP`, `CBAS`, `ESTA`, `ESTP`. Edificios de 2 pisos: `L`, `M`, `N1`.

## 3. Lo que ya existe y debes reutilizar (no reescribir)
* `src/modules/datos`: `ContenidoMapa`/`MapaPublicado` (Zod), `construirEntidades`, `buscar` (puntaje exacto del original + aproximada), `mapaSinonimos`,
  `repartirBSP`/`distribuirInterior` (rectángulos de aulas por piso), geometría (`areaFirmada` con signo, `esRectangulo`, `limites`…), `validarContenido`, `resumenCompletitud`.
* `src/modules/config`: constantes de `Config.pde`, `PALETA`, `colorTipo()`, categorías.
* `src/lib`: `entornoPublico()`, `crearClientePublico()`, `obtenerMapaPublicado()` (rpc `mapa_publicado`), tipos de BD.
* Datos de demostración sin Supabase: **pendiente** — crear `npm run datos:snapshot` que genere `public/mapa-demo.json` desde los CSV (`importarOriginal`) para correr la maqueta sin BD.

## 4. Sprint 2 · alcance (Fase 1: réplica fiel)
1. **Carga**: Server Component/Route que lee `mapa_publicado` (o `mapa-demo.json`), `MapaPublicadoSchema.parse`, TanStack Query en cliente. Realtime «nueva versión» llega en el Sprint 5.
2. **`modules/escena`** (R3F): mesa con borde (`BASE_MARGEN` 34, `BASE_GROSOR` 26); suelo procedural (pasto, caminos, estacionamientos, canchas, sombras; hay `caminos.png` 3200×1676 y `croquis.jpg` en el original);
   edificios extruidos del polígono con fachada y techo translúcido (la normal de cada muro usa el signo de `areaFirmada`); zonas planas (`es_zona`); 178 árboles con `InstancedMesh`; arco «BIENVENIDO · ITS MOTUL».
   Geometría pura (extrusión, normales, mapeo (x, y, z) → (x, z, y)) en `.ts` con pruebas.
3. **`modules/camara`**: controlador orbital propio con suavizado; giro, pan (clic derecho, Shift, WASD, Q/E), zoom (rueda/pinch), pitch 9°–88°, distancia 90–5200, FOV 42°; vistas general/aérea/perfil;
   encuadre que deja libre el panel; gestos táctiles (un dedo gira, dos dedos mueven y hacen zoom). Matemática pura con pruebas.
4. **Picking**: hover y clic por raycasting; clic = seleccionar y volar; doble clic/doble toque = abrir interior.
5. **Interior** (solo edificios rectangulares con espacios, como el original): techo fuera, plantas separadas (`EXPLOSION_PISOS` 30), selector ambas/baja/alta, espacios por tipo y color (`colorTipo`), clic por aula; usa `distribuirInterior`.
6. **Buscador + panel**: barra con atajo `/`, resultados con puntaje, filtros (Edificios, Aulas y labs, Administrativos, Carreras, Extraescolares; Profesores según el ajuste `busqueda.incluir_profesores`),
   panel por tipo (descripción, horario, ubicación navegable, «Ver interior»; «Cómo llegar» visible pero deshabilitado hasta el Sprint 3), Escaparate tecnológico de ISC (recorrido por `carrera_lugares`).
7. **Estado** con Zustand (`escena`: selección, hover, interior, piso; `ui`: búsqueda, filtros, panel). Textos en `src/messages/{es,en}.json`.
8. **Pruebas**: Vitest (extrusión, cámara, estado), Playwright (clic en edificio → panel; doble clic → interior y selector de piso; `/` + «director» → Dirección General; filtros; perfil táctil Pixel 7), medición de FPS registrada.
9. **Docs**: actualizar README, PLAN (tabla de sprints), SUPUESTOS, README de los módulos tocados y este traspaso para el Sprint 3.

**Criterios de aceptación**: `npm run check`, `npm run build`, `npm run test:db` y `npm run test:e2e` pasan · se ven los 20 edificios con color/alto del CSV, 4 zonas planas, 178 árboles y el arco · se abre el interior de los edificios rectangulares con espacios ·
buscar «director» selecciona Dirección General, vuela y abre su planta · sin errores de consola · árboles instanciados · 60 fps en escritorio de gama media (documentar cómo se midió) · primera pantalla < 3 s en build local.

## 5. Hallazgos del original que ahorran tiempo
* **Controles del original** (verificar en `ITSM_Guia3D.pde`, `keyPressed`): `/` o `B` o Ctrl+F buscan; `Tab` alterna modo libre/dirigida; `H`/`?` ayuda; `I` interior; `F` seguir; espacio pausa; `R` reinicia; `1/2/3` vistas; `L` etiquetas; `C` croquis; `G` diálogo; `M` minimapa; `[`/`]` pisos.
* La ubicación de un espacio se muestra «Edificio · planta baja/alta · Tipo» (ya está en `buscar.ts`).
* Interior solo si el polígono es rectángulo alineado a ejes (`esRectangulo`, tolerancia 0.6) y hay espacios; margen 2.2 y tabique 1.1 (ya en `bsp.ts`).
* Original: Chaikin ×2, remuestreo a 4 u, Douglas-Peucker 15, 75 m/min, 140 u/s (en `config`, se usan en el Sprint 3).
* **Poncho** (Sprint 3): ver PLAN §4. El GLB tiene 26 huesos, 28 448 vértices, 38 605 triángulos, 6.1 MB y mide 0.804 de alto (Y arriba, Z al frente); regla de portado a Three: Euler 'YZX' con ángulos (−rx, −rz, −ry). Validar con brazos relajados (L_ARM RY +58°).
* Los CSV usan CRLF y comillas; `parsearCsv` ya lo maneja. `ejemplo = 1` marca datos de muestra (no inventar datos oficiales: lo nuevo va como EJEMPLO).
* `croquis_sin_simbologia.png` (1733×800) no coincide con `croquis.jpg` (1600×838): usar el segundo como base.

## 6. Convenciones y trampas
* Identificadores y SQL en español sin acentos; textos visibles con acentos; todo texto de interfaz en i18n.
* Migraciones nuevas: archivo con marca de tiempo posterior, `GRANT` explícitos, RLS, comentarios (`comment on`), y regenerar `docs/DICCIONARIO_DATOS.md` y `database.types.ts`.
* Toda tabla nueva con `version_id` → añadir a `tablas_versionadas()` (la prueba de integridad falla si falta).
* Next 16: `src/proxy.ts` (no `middleware.ts`), `params` es una promesa, `next lint` no existe (se usa `eslint .`).
* `NEXT_PUBLIC_*` se incrusta al compilar: tras cambiar variables hay que recompilar.
* El navegador con `Accept-Language: en` se redirige a `/en`; en Playwright ya se fija `es-MX`.

## 7. Cierre de sprint (qué entregar)
Zip `guia-3d-itsm-sprint-N.zip` sin `node_modules`/`.next`, con `LEEME.txt`, y la tabla «verificado / no verificado» honesta en PLAN §7. Ejecutar la verificación desde una copia limpia (`npm ci`) antes de empaquetar.
