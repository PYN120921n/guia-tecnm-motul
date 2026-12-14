# Avance · Sprint 2 (guía visible) + administrador del mapa

Fecha de este avance: 11 dic 2026. Este documento sustituye al avance anterior («lógica sin render»).

## Qué verifiqué y qué no
* **Verificado aquí:** `npx tsc --noEmit`, `npx eslint src scripts --max-warnings=0` y `npx next build` pasan (rutas `/`, `/admin`, `/estado`, `/api/mapa`, `/api/admin/*`).
* **NO verificado (sigue pendiente):** no se abrió en un navegador (ni el 3D, ni el HUD, ni el editor), no se ejecutaron las pruebas unitarias,
  de base de datos ni Playwright, y no se probó contra Supabase. Por orden del usuario no se escribieron pruebas nuevas. Hay que esperar
  ajustes visuales y de interacción en la primera ejecución real.

## Hecho en este avance
**Guía del visitante (igual que las fotos de la versión original)**
* Portada con Poncho en 3D (GLB) y las 6 acciones; barra superior (marca, buscador, modos, acerca, ayuda, idioma, salir); barra de vistas (3D, aérea,
  perfil, etiquetas, croquis plano, inicio, zoom); brújula; minimapa vectorial con la vista de la cámara; pista inferior; etiquetas flotantes; tooltip.
* Escena R3F: mesa con placa, suelo procedural, edificios con fachada/techo/parapeto/puerta, interior abierto por plantas con espacios, zonas
  (canchas, estacionamientos, plazas, jardines), árboles y autos instanciados, arco de entrada, marcadores, cámara orbital con gestos.
* Poncho 3D animado por código (reposo, saludo, caminata, señalar, festejo) y como guía: ruta más corta (Dijkstra), cinta con flechas, indicaciones,
  pausa/velocidad/repetir/seguir, globo de diálogo. Panel de información con todos los bloques, buscador accesible y filtros, ventanas de datos,
  misión/visión, carreras y controles, croquis plano 2D, atajos de teclado, i18n es/en, responsive (hoja inferior en celular), respaldo sin WebGL.
* Paleta del logo del TecNM Motul (S-27).

**Administrador `/admin`**
* Acceso con contraseña (S-32). Plano 2D con zoom/desplazamiento y herramientas: seleccionar/mover/editar vértices, rectángulo, polígono, varita mágica,
  árboles (pincel y borrador), caminos, puerta, entrada, medir (calibra metros por unidad). Deshacer/rehacer, rejilla con imán, borrador local, importar/exportar JSON.
* **Croquis → 3D:** subir imagen (fondo con opacidad), «Empezar mapa nuevo con este croquis», detección automática de edificios (líneas o colores) y de árboles,
  varita mágica por clic. Vista 3D en vivo al lado (clic en 3D selecciona en el plano) y opción de suelo con el croquis.
* Inspector: nombre, tipo, plantas, alto, color, descripción, horario, girar, escalar, duplicar, eliminar, plantar árboles, espacios (aulas/labs) por planta.
* Validar / Reparar automáticamente / Publicar (archivo o Supabase, S-31).

## Riesgos conocidos (revisar primero)
1. **Poses de Poncho** (`src/modules/poncho/poses.ts`): los ejes se dedujeron del GLB (huesos con rotación nula, brazos por ±X). Si algún miembro sale al revés, ajustar el signo ahí.
2. **Rendimiento** al regenerar el suelo (textura 3200×1676) cuando el editor cambia mucho; ya hay antirrebote de 300 ms.
3. **Algoritmos del croquis** (`src/modules/admin/croquis.ts`): escritos y revisados, pero sin probar con un croquis real; calibrar sensibilidad/tolerancia con el croquis del campus.
4. **Publicar en Supabase** (`src/lib/supabase/publicar.ts`) reutiliza el sembrado; sin Docker no se probó.
5. Las pruebas existentes (95 unitarias, E2E) no se re-ejecutaron; se actualizaron `paleta.test.ts` y `tests/e2e/humo.spec.ts` por los cambios de paleta y rutas.

## Falta (en orden sugerido)
1. Primera ejecución real y pulido visual contra las 4 fotos (portada, vista 3D, perfil con arco y Poncho, etiquetas).
2. Probar el administrador con el croquis real; afinar detección, varita y reparación; i18n del administrador.
3. Publicar también el croquis (Storage/archivo) si se quiere mostrarlo a visitantes.
4. Edición de carreras, personal, extraescolares, avisos, versiones y restauración desde el administrador (Sprint 5), con Supabase Auth + MFA.
5. Pruebas (cuando el usuario lo autorice): unitarias de `edicion.ts`/`croquis.ts`, E2E de portada, búsqueda, ruta y publicación.
6. Sprint 3 pendiente del plan: rutas compartidas con QR, rutas accesibles, tours por carrera más ricos; Sprint 4: kioscos.
