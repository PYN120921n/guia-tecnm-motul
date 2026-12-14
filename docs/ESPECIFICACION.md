# Especificación original (entregada por el cliente, sin cambios)

> Fuente de verdad de los requisitos. Los sprints implementan sus fases; si algo no está aquí ni en `docs/SUPUESTOS.md`, es una decisión por tomar.

ROL Y MISIÓN
Actúa como un equipo senior (arquitecto de software, full-stack, ingeniero 3D y
diseñador UX). Construye una réplica mejorada y profesional de la "Guía Interactiva 3D
del ITS Motul", hoy hecha en Processing 4. Te adjunto el zip (código .pde, CSV de
data/, croquis, 15 poses PNG y felinos_rigged.glb, la mascota). Estúdialo completo
antes de programar y conserva su identidad, paleta, funciones y lógica de rutas.
Uso: app de exposición en kioscos táctiles ubicados en puntos estratégicos del TecNM
Campus Motul y, a la vez, web pública que funcione bien en celular.

REGLAS DE TRABAJO
- Autonomía total: construye el alcance completo con tu criterio, sin detenerte a
  preguntar qué priorizar. Si algo es ambiguo, asume y anótalo en docs/SUPUESTOS.md.
- Entrega por fases (al final). Si no cabe en una respuesta, termina la fase en curso
  y sigue cuando yo escriba "continúa", sin repetir contexto.
- Código completo y ejecutable, sin marcadores de posición. Cada fase compila, pasa
  sus pruebas y se puede demostrar.
- Un solo lenguaje: TypeScript en todo (front, back, scripts, seeds, edge functions);
  SQL solo en migraciones. Interfaz en español con textos en archivos de i18n.

STACK
- Next.js (App Router, versión estable actual) + React + Tailwind.
- Supabase: Postgres, Auth, Storage, Realtime, RLS y Edge Functions.
- Three.js con React Three Fiber y drei. Zustand, TanStack Query, Zod, next-intl.
- PWA con service worker (Serwist o Workbox). Vitest + Playwright. GitHub Actions.
- Supabase CLI para migraciones, seed y tipos generados; entornos dev/staging/prod.
  Despliegue en Vercel + Supabase.

ARQUITECTURA
- src/modules/ espeja las pestañas de Processing y suma las nuevas: config, datos,
  camara, escena, ruta, poncho, ui, panel, dialogo, mision, kiosco, qr, planos, admin,
  realtime, analitica, emergencia. La lógica pura (grafo, búsqueda, indicaciones,
  BSP, calibración) va en TypeScript sin React y con pruebas.
- Una sola fuente de verdad de coordenadas: 1 unidad = 1 px del croquis base
  (1600x838), x=este, y=sur, z=arriba, ~0.25 m por unidad. Todo plano subido se
  calibra a ese sistema (hoy el croquis plano y el de la maqueta no coinciden).
- Preparado para varios campus (campus_id en todas las tablas).

MODELO DE DATOS (migraciones + RLS: lectura pública de lo publicado, escritura por rol)
- campus, mapa_versiones (borrador|publicada, notas, autor, fecha), ajustes.
- planos: tipo (campus|edificio|planta|evacuacion|accesibilidad), edificio_id, piso,
  imagen en Storage, tamaño, calibración (2-3 puntos de control -> transformación
  afín), opacidad, capa visible, versión.
- edificios (polígono, puerta, alto, pisos, color, tipo), espacios (polígono opcional;
  si falta, reparto BSP por "ancho"), personal, carreras, extraescolares,
  sinonimos, avisos (contenido del modo atracción), pois (baños, agua, DEA, extintor,
  salida de emergencia, punto de reunión, cajero, estacionamiento accesible).
- grafo_nodos (x, y, piso, edificio_id, tipo: camino|acceso|puerta|escalera|elevador|
  rampa|entrada) y grafo_aristas (a, b, costo, accesible, techada).
- puntos_salida (nombre, nodo, orientación, tipo: kiosco|letrero_qr|entrada|manual,
  activo): cada kiosco y cada letrero QR es un punto de salida.
- rutas_compartidas (código corto, desde, destinos, opciones, snapshot de la ruta,
  versión del mapa, expira_en), kioscos_estado (heartbeat), eventos_analitica
  (anónimos), comentarios, auditoria, perfiles y roles.

FUNCIONES BASE (réplica fiel; sigue la lógica de los .pde)
1. Escena y cámara (Escena.pde, Camara.pde): mesa con borde, suelo procedural (pasto,
   caminos, estacionamientos, canchas, sombras), edificios extruidos del polígono con
   fachada y techo translúcido, zonas planas (alto=0), árboles instanciados, arco
   "BIENVENIDO · ITS MOTUL". Cámara orbital suavizada: girar, mover (clic derecho,
   Shift, WASD, Q/E), zoom, pitch 9°-88°, distancia 90-5200, FOV 42°, vistas
   general/aérea/perfil, encuadre que deja libre el panel.
2. Picking e interior: hover y clic por raycasting; clic = seleccionar y volar; doble
   clic = abrir interior (techo fuera, plantas separadas, selector ambas/baja/alta,
   espacios por tipo y color, clic por aula). Con plano de planta, se usa como piso.
3. Buscador y panel (Datos.pde, Panel.pde): sin acentos, tokens, sinónimos editables,
   puntaje por título, filtros (Edificios, Aulas y labs, Administrativos, Carreras,
   Extraescolares; Profesores activable), atajo "/". Panel por tipo con descripción,
   horario, ubicación navegable, "Cómo llegar" y "Ver interior". La carrera ISC es el
   "Escaparate tecnológico" con recorrido automático por sus laboratorios.
4. Rutas (Ruta.pde): Dijkstra/A*, suavizado Chaikin x2 y remuestreo a 4 u, cinta con
   flechas animadas y anillo en el destino, mascota a 140 u/s (x1/x2/x3) con pausa,
   repetir, progreso y cámara que la sigue; indicaciones en texto (Douglas-Peucker
   tol. 15, giros, metros, minutos, referencia, lado de la puerta). Modos "libre" y
   "dirigida" (atenúa los demás edificios).
5. Mascota Poncho (Poncho3D.pde, Dialogo.pde): GLB con 26 huesos y sin animaciones,
   así que animación procedural por hueso (caminar sincronizado con la velocidad,
   reposo con respiración y cola, saludar, festejar, señalar, pensar, invitar) con
   suavizado, y globo de diálogo corto (~4.5 s). Respaldo: sprites PNG.
6. HUD (UI.pde, Mision.pde): portada con accesos (Explorar, Búsqueda dirigida, Datos
   del ITS, Misión y visión, Carreras, Controles), barra superior, barra lateral con
   brújula, minimapa, tooltips, avisos, ayuda y "Acerca". Paleta #1B303A #263E4A
   #1A9791 #EB684F #E3B04B #FFB420 #F7F4EB #697777 #C3D3CF; fuente Lato.

SUPERPODERES (lo nuevo)
A. Varios puntos de salida
- Cada kiosco abre en /k/[punto] con "Estás aquí": el mapa se orienta hacia donde mira
  la pantalla y las indicaciones dicen "a tu izquierda/derecha".
- Letreros QR de ubicación: el admin genera e imprime (PDF A4/A3) un QR por punto; al
  escanearlo con el celular, ese punto queda como origen sin necesidad de kiosco.
- En cualquier dispositivo: elegir "Desde" en una lista, tocando el mapa (se ajusta al
  nodo más cercano) o con GPS (georreferenciado y calibrado en admin); intercambiar
  origen y destino; rutas con varias paradas y orden optimizado.
- Rutas multipiso (escaleras, elevadores, rampas) y opciones: más corta, accesible
  (sin escaleras) o techada, con tiempo estimado según la opción.
B. QR para llevarse la ruta
- Al elegir una ruta: botón "Llevar en mi celular" -> QR grande con enlace corto
  /r/[código] (aleatorio, expira, sin datos personales, con límite de tasa).
- La página móvil abre sin instalar nada: mapa 2D con la ruta (3D opcional), pasos,
  tiempo y accesibilidad, con botones Descargar PNG/PDF (con QR para reabrir),
  Compartir (WhatsApp / Web Share), Guardar sin conexión e Instalar PWA.
- "Navegar en vivo": punto azul con GPS, rumbo, aviso y recálculo al desviarse y voz
  opcional (es-MX). En celular la mascota usa sprites 2D salvo que el equipo aguante 3D.
- La ruta guarda un snapshot y la versión del mapa: sigue sirviendo aunque el mapa se
  actualice; si cambió, avisa y ofrece recalcular.
C. Planos en tiempo real (admin)
- Subir planos (PNG/JPG/SVG/PDF; los PDF se rasterizan en el navegador) del campus y de
  cada edificio y planta, con recorte, rotación, calibración con 2-3 puntos de control
  y capas con opacidad (Croquis, Plano de conjunto, Evacuación, Accesibilidad) que el
  visitante puede activar.
- Editores sobre el plano con deshacer/rehacer y ajuste magnético: polígonos de
  edificios y espacios, puertas, grafo de caminos, puntos de salida y POIs.
  Validaciones: toda puerta y punto de salida alcanzable, sin nodos aislados ni
  polígonos inválidos; tablero de completitud (cuántos datos siguen como EJEMPLO).
- Vista previa 3D en vivo; borrador -> publicar. Publicar crea una versión nueva (con
  historial y reversión en un clic) y Supabase Realtime la propaga a todos los
  clientes: cambio con fundido, sin recargar. Los kioscos esperan a estar inactivos y
  las rutas en curso terminan con su snapshot.
- Importar/exportar CSV compatibles con los originales; subida optimizada (WebP/AVIF,
  miniaturas, límite de peso).
D. Modo exposición / kiosco
- Pantalla completa táctil: botones >= 56 px, teclado en pantalla en español (ñ y
  acentos), gestos (un dedo gira, dos dedos mueven y hacen zoom), sin selección de
  texto ni menú contextual, cursor oculto y escala de UI configurable.
- Modo atracción tras N segundos sin uso: cámara en giro suave, Poncho invita a tocar y
  rota contenido (carreras, logros, proyectos, eventos y avisos del admin con vigencia
  y kioscos destino). Aviso "¿Sigues ahí?" y reinicio total del estado (búsqueda,
  selección, ruta) para proteger la privacidad.
- Resiliencia: PWA offline-first (datos y planos en caché, sincroniza al volver la red),
  recuperación automática ante errores, recarga programada en horario muerto, Wake Lock,
  modo 2D automático sin WebGL o con FPS bajos y calidad adaptable.
- Operación: heartbeat por kiosco (versión, FPS, errores, conexión, uptime), panel de
  estado con alertas y comandos remotos por Realtime (recargar, cambiar punto de salida,
  mostrar aviso, modo emergencia). Guía de instalación (Chromium en modo kiosco,
  arranque automático, bloqueo de gestos del sistema).
E. Accesibilidad e idiomas
- Modo accesible: interfaz en la mitad inferior de la pantalla, alto contraste, texto
  grande, teclado completo, ARIA, voz de Poncho (TTS es-MX), subtítulos y respeto a
  prefers-reduced-motion. Español e inglés, listo para más idiomas (p. ej. maya).
F. Contenido y utilidad
- Buscador tolerante a errores (pg_trgm + unaccent), búsqueda por voz, accesos rápidos
  (Servicios Escolares, Biblioteca, Baños, Cafetería, Dirección, Salida), "Lo más
  buscado" y "¿Qué hay cerca?" desde el punto de salida.
- Fichas con fotos, horarios, eventos del día y avisos. Modo aspirantes (carreras,
  requisitos, convocatoria, contacto y QR al sitio institucional).
- Modo emergencia (lo activa el admin): rutas de evacuación, salidas, puntos de reunión
  y DEA superpuestos en todos los kioscos y en la web.
- Valoración rápida al terminar una ruta y botón "Reportar error del mapa" que llega a
  una bandeja del admin.
G. Analítica y administración
- Eventos anónimos (búsquedas sin resultado, destinos más pedidos, rutas, escaneos de
  QR, uso por kiosco y hora) con tableros, filtros por fecha y exportación CSV.
- Roles (superadmin, editor de mapas, editor de contenido, solo lectura), invitación por
  correo, MFA para admins, bitácora de auditoría y presencia (quién edita qué).
- Textos institucionales (acerca, misión y visión) y avisos editables desde el admin.

CALIDAD, SEGURIDAD Y OPERACIÓN
- Rendimiento: instancing, mallas fusionadas, GLB con Draco/Meshopt, texturas KTX2/WebP,
  carga diferida. Metas: primera pantalla < 3 s y 60 fps en kiosco, 30 fps en celulares
  de gama media; Lighthouse CI.
- Seguridad: RLS en todas las tablas, validación con Zod en cliente y servidor,
  middleware para /admin, límite de tasa en enlaces cortos, CSP, secretos en variables
  de entorno y respaldos. Sin cookies de seguimiento ni datos personales; aviso de
  privacidad conforme a la normativa mexicana aplicable.
- Pruebas: Vitest (grafo, rutas, indicaciones, búsqueda, BSP, calibración), Playwright
  (flujos táctiles, QR, offline, kiosco, admin) y regresión visual.
- Docs: README, manual de admin, guía de kioscos, diccionario de datos, ADRs y runbook.

FASES (cada una con demo y pruebas)
0. docs/PLAN.md (arquitectura, decisiones, riesgos), esquema SQL + RLS + seed desde los
   CSV, CI.
1. Réplica fiel: escena, cámara, picking, interior, buscador y panel.
2. Rutas, mascota con GLB, HUD completo y portada.
3. Puntos de salida, letreros QR, QR de ruta, página móvil y navegación en vivo.
4. Admin: planos, calibración, editores, publicar y Realtime.
5. Modo kiosco, atracción, offline, monitoreo y control remoto.
6. Accesibilidad, idiomas, analítica, emergencia, rendimiento, pruebas y documentación.
