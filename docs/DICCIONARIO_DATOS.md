# Diccionario de datos

> Generado con `npm run docs:diccionario` a partir de la base de datos; no editar a mano.
> Los comentarios provienen de `supabase/migrations/*_comentarios.sql`.

Convenciones: nombres en español y snake_case; el contenido del mapa lleva `campus_id` + `version_id`
(clave primaria compuesta que empieza por `version_id`); coordenadas en unidades del croquis base
(1 unidad = 1 px ≈ 0.25 m, x = este, y = sur).

## Tablas

### `ajustes`

Configuración por campus (clave → jsonb). Los marcados publico los lee cualquiera.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `clave` | text | no |  |  |
| `valor` | jsonb | no |  |  |
| `publico` | boolean | no | `false` | true = lo puede leer cualquier visitante (los kioscos lo necesitan sin sesión). |
| `descripcion` | text | no | `''::text` |  |
| `actualizado_en` | timestamp with time zone | no | `now()` |  |
| `actualizado_por` | uuid | sí |  |  |

### `arboles`

Árboles instanciados en la escena 3D. Versionado.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `version_id` | uuid | no |  |  |
| `id` | uuid | no | `gen_random_uuid()` |  |
| `x` | double precision | no |  |  |
| `y` | double precision | no |  |  |
| `r` | real | no |  |  |
| `tono` | real | no | `0.5` |  |

### `auditoria`

Bitácora de acciones de usuarios autenticados (solo superadmin la lee).

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `id` | bigint | no |  |  |
| `campus_id` | uuid | sí |  |  |
| `usuario_id` | uuid | sí |  |  |
| `tabla` | text | no |  |  |
| `accion` | text | no |  |  |
| `fila_pk` | jsonb | no | `'{}'::jsonb` |  |
| `antes` | jsonb | sí |  |  |
| `despues` | jsonb | sí |  |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |

### `avisos`

Avisos, eventos y contenido del modo atracción, con vigencia y kioscos destino. No versionado.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |  |
| `campus_id` | uuid | no |  |  |
| `tipo` | text | no | `'aviso'::text` |  |
| `titulo` | text | no |  |  |
| `cuerpo` | text | no | `''::text` |  |
| `imagen_path` | text | sí |  |  |
| `idioma` | text | no | `'es'::text` |  |
| `espacio_codigo` | text | sí |  |  |
| `edificio_codigo` | text | sí |  |  |
| `inicia_en` | timestamp with time zone | sí |  |  |
| `termina_en` | timestamp with time zone | sí |  |  |
| `vigente_desde` | timestamp with time zone | sí |  |  |
| `vigente_hasta` | timestamp with time zone | sí |  |  |
| `kioscos_destino` | text[] | no | `'{}'::text[]` | Códigos de kiosco; vacío = todos. |
| `prioridad` | smallint | no | `0` |  |
| `publicado` | boolean | no | `false` |  |
| `ejemplo` | boolean | no | `false` |  |
| `creado_por` | uuid | sí |  |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `actualizado_en` | timestamp with time zone | no | `now()` |  |

### `campus`

Plantel. Lectura pública; versión publicada y modo emergencia se propagan por Realtime.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |  |
| `slug` | text | no |  |  |
| `nombre` | text | no |  |  |
| `nombre_corto` | text | no | `''::text` |  |
| `institucion` | text | no | `''::text` |  |
| `zona_horaria` | text | no | `'America/Merida'::text` |  |
| `idioma_predeterminado` | text | no | `'es'::text` |  |
| `idiomas` | text[] | no | `'{es,en}'::text[]` |  |
| `mapa_ancho` | double precision | no | `1600` |  |
| `mapa_alto` | double precision | no | `838` |  |
| `metros_por_unidad` | double precision | no | `0.25` |  |
| `version_publicada_id` | uuid | sí |  |  |
| `modo_emergencia` | boolean | no | `false` |  |
| `emergencia_desde` | timestamp with time zone | sí |  |  |
| `emergencia_mensaje` | text | no | `''::text` |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `actualizado_en` | timestamp with time zone | no | `now()` |  |

### `carrera_lugares`

Laboratorios/edificios que recorre una carrera, en orden. Versionado.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `version_id` | uuid | no |  |  |
| `carrera_codigo` | text | no |  |  |
| `orden` | integer | no |  |  |
| `espacio_codigo` | text | sí |  |  |
| `edificio_codigo` | text | sí |  |  |

### `carreras`

Carreras (la marcada escaparate = «Escaparate tecnológico»). Versionado.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `version_id` | uuid | no |  |  |
| `codigo` | text | no |  |  |
| `nombre` | text | no |  |  |
| `siglas` | text | no | `''::text` |  |
| `color` | text | no | `'#1A9791'::text` |  |
| `descripcion` | text | no | `''::text` |  |
| `perfil` | text[] | no | `'{}'::text[]` |  |
| `datos` | text[] | no | `'{}'::text[]` |  |
| `logros` | text[] | no | `'{}'::text[]` |  |
| `escaparate` | boolean | no | `false` | true = "Escaparate tecnológico" (recorrido automático por sus laboratorios). |
| `fotos` | text[] | no | `'{}'::text[]` |  |
| `orden` | integer | no | `0` |  |
| `ejemplo` | boolean | no | `false` |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `actualizado_en` | timestamp with time zone | no | `now()` |  |

### `comandos_kiosco`

Órdenes remotas a kioscos (recargar, cambiar punto, mostrar aviso, emergencia) vía Realtime.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |  |
| `campus_id` | uuid | no |  |  |
| `kiosco_codigo` | text | sí |  |  |
| `tipo` | text | no |  |  |
| `payload` | jsonb | no | `'{}'::jsonb` |  |
| `creado_por` | uuid | sí |  |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `expira_en` | timestamp with time zone | no | `(now() + '00:10:00'::interval)` |  |

### `comentarios`

Bandeja del administrador: errores del mapa, valoraciones y sugerencias.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |  |
| `campus_id` | uuid | no |  |  |
| `tipo` | text | no |  |  |
| `mensaje` | text | no | `''::text` |  |
| `valoracion` | smallint | sí |  |  |
| `contexto` | jsonb | no | `'{}'::jsonb` |  |
| `kiosco_codigo` | text | sí |  |  |
| `dispositivo` | text | sí |  |  |
| `estado` | text | no | `'nuevo'::text` |  |
| `nota_admin` | text | no | `''::text` |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `atendido_por` | uuid | sí |  |  |
| `atendido_en` | timestamp with time zone | sí |  |  |

### `edificios`

Edificios y zonas planas (alto = 0) con polígono, puerta, pisos y color. Versionado.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `version_id` | uuid | no |  |  |
| `codigo` | text | no |  |  |
| `nombre` | text | no |  |  |
| `subtitulo` | text | no | `''::text` |  |
| `tipo` | text | no | `'Sin identificar'::text` |  |
| `descripcion` | text | no | `''::text` |  |
| `horario` | text | no | `''::text` |  |
| `pisos` | smallint | no | `1` |  |
| `alto` | double precision | no | `24` | Altura de extrusión en unidades; 0 = zona plana (cancha, estacionamiento). |
| `color` | text | no | `'#C3D3CF'::text` |  |
| `poligono` | jsonb | no |  | Vértices [[x,y],...] en unidades del croquis (x este, y sur). |
| `puerta_x` | double precision | no |  |  |
| `puerta_y` | double precision | no |  |  |
| `es_zona` | boolean | sí | `(alto <= (0.1)::double precision)` | generada |
| `fotos` | text[] | no | `'{}'::text[]` |  |
| `orden` | integer | no | `0` |  |
| `ejemplo` | boolean | no | `false` |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `actualizado_en` | timestamp with time zone | no | `now()` |  |

### `espacios`

Aulas, laboratorios, oficinas… por edificio y piso; sin polígono se reparten por BSP según ancho. Versionado.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `version_id` | uuid | no |  |  |
| `codigo` | text | no |  |  |
| `edificio_codigo` | text | no |  |  |
| `piso` | smallint | no | `1` |  |
| `nombre` | text | no |  |  |
| `etiqueta` | text | no | `''::text` |  |
| `tipo` | text | no | `'Aula'::text` |  |
| `ancho` | double precision | no | `1` | Peso relativo para el reparto BSP del piso (Datos.pde: repartirBSP). |
| `descripcion` | text | no | `''::text` |  |
| `horario` | text[] | no | `'{}'::text[]` | Una línea por bloque: "Lun 10:00-12:00 · Materia". |
| `poligono` | jsonb | sí |  |  |
| `fotos` | text[] | no | `'{}'::text[]` |  |
| `orden` | integer | no | `0` |  |
| `ejemplo` | boolean | no | `false` |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `actualizado_en` | timestamp with time zone | no | `now()` |  |

### `eventos_analitica`

Eventos anónimos de uso (sin IP, sin usuario, sin cookies de seguimiento).

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `id` | bigint | no |  |  |
| `campus_id` | uuid | no |  |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `tipo` | text | no |  |  |
| `dispositivo` | text | no | `'desconocido'::text` |  |
| `kiosco_codigo` | text | sí |  |  |
| `punto_codigo` | text | sí |  |  |
| `idioma` | text | sí |  |  |
| `modo` | text | sí |  |  |
| `destino_tipo` | text | sí |  |  |
| `destino_codigo` | text | sí |  |  |
| `termino` | text | sí |  |  |
| `resultados` | integer | sí |  |  |
| `duracion_ms` | integer | sí |  |  |
| `version_mapa` | integer | sí |  |  |
| `sesion_efimera` | text | sí |  | Identificador de la sesión de pantalla; jamás se guarda en el dispositivo. |
| `meta` | jsonb | no | `'{}'::jsonb` |  |

### `extraescolares`

Actividades extraescolares y su lugar. Versionado.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `version_id` | uuid | no |  |  |
| `codigo` | text | no |  |  |
| `nombre` | text | no |  |  |
| `espacio_codigo` | text | sí |  |  |
| `edificio_codigo` | text | sí |  |  |
| `horario` | text | no | `''::text` |  |
| `instructor` | text | no | `''::text` |  |
| `descripcion` | text | no | `''::text` |  |
| `fotos` | text[] | no | `'{}'::text[]` |  |
| `orden` | integer | no | `0` |  |
| `ejemplo` | boolean | no | `false` |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `actualizado_en` | timestamp with time zone | no | `now()` |  |

### `grafo_aristas`

Aristas no dirigidas del grafo; costo = longitud, accesible = sin escaleras, techada. Versionado.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `version_id` | uuid | no |  |  |
| `id` | uuid | no | `gen_random_uuid()` |  |
| `a` | uuid | no |  |  |
| `b` | uuid | no |  |  |
| `costo` | double precision | no |  | Longitud en unidades del mapa; se calcula desde los nodos si no se indica. |
| `accesible` | boolean | no | `true` | false = tramo con escaleras (excluido de la ruta accesible). |
| `techada` | boolean | no | `false` |  |

### `grafo_nodos`

Nodos del grafo de caminos (camino, acceso, puerta, escalera, elevador, rampa, entrada). Versionado.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `version_id` | uuid | no |  |  |
| `id` | uuid | no | `gen_random_uuid()` |  |
| `x` | double precision | no |  |  |
| `y` | double precision | no |  |  |
| `piso` | smallint | no | `1` |  |
| `tipo` | tipo_nodo | no | `'camino'::tipo_nodo` |  |
| `edificio_codigo` | text | sí |  |  |
| `etiqueta` | text | no | `''::text` | Referencia original del CSV (columna ref): código de edificio, acc_<código> o ENTRADA. |
| `ejemplo` | boolean | no | `false` |  |

### `kioscos_credenciales`

Hash del token de cada kiosco. Solo service_role.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `codigo` | text | no |  |  |
| `token_hash` | text | no |  |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `rotado_en` | timestamp with time zone | sí |  |  |

### `kioscos_estado`

Registro de kioscos y su último latido (versión, FPS, errores, conexión). Sin secretos.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `codigo` | text | no |  |  |
| `nombre` | text | no |  |  |
| `punto_codigo` | text | sí |  |  |
| `activo` | boolean | no | `true` |  |
| `ultimo_latido` | timestamp with time zone | sí |  |  |
| `version_app` | text | sí |  |  |
| `version_mapa` | integer | sí |  |  |
| `fps_promedio` | real | sí |  |  |
| `errores_recientes` | integer | no | `0` |  |
| `conexion` | text | sí |  |  |
| `modo` | text | sí |  |  |
| `uptime_segundos` | bigint | sí |  |  |
| `info` | jsonb | no | `'{}'::jsonb` |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `actualizado_en` | timestamp with time zone | no | `now()` |  |

### `limites_tasa`

Contadores de límite de tasa por clave (hash de IP) y ventana. Solo service_role.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `clave` | text | no |  |  |
| `ventana` | timestamp with time zone | no |  |  |
| `conteo` | integer | no | `0` |  |

### `mapa_versiones`

Historial del mapa: un borrador por campus; publicar lo vuelve inmutable y archiva la versión anterior.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |  |
| `campus_id` | uuid | no |  |  |
| `numero` | integer | no |  |  |
| `estado` | estado_version | no | `'borrador'::estado_version` |  |
| `notas` | text | no | `''::text` |  |
| `autor_id` | uuid | sí |  |  |
| `origen_version_id` | uuid | sí |  |  |
| `georreferencia` | jsonb | sí |  | Puntos de control GPS → coordenadas del mapa y transformación afín. |
| `huella` | text | sí |  | md5 del contenido canónico: evita publicar un borrador sin cambios. |
| `creada_en` | timestamp with time zone | no | `now()` |  |
| `publicada_en` | timestamp with time zone | sí |  |  |

### `perfiles`

Datos de perfil de los usuarios administradores (1:1 con auth.users).

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `id` | uuid | no |  |  |
| `nombre` | text | no | `''::text` |  |
| `idioma` | text | no | `'es'::text` |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `actualizado_en` | timestamp with time zone | no | `now()` |  |

### `personal`

Personal administrativo y docente. Los docentes solo se buscan si el ajuste busqueda.incluir_profesores es true. Versionado.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `version_id` | uuid | no |  |  |
| `codigo` | text | no |  |  |
| `nombre` | text | no |  |  |
| `titular` | text | no | `''::text` |  |
| `categoria` | text | no | `'Administrativo'::text` |  |
| `puesto` | text | no | `''::text` |  |
| `area` | text | no | `''::text` |  |
| `espacio_codigo` | text | sí |  |  |
| `edificio_codigo` | text | sí |  |  |
| `carrera_codigo` | text | sí |  |  |
| `horario` | text | no | `''::text` |  |
| `descripcion` | text | no | `''::text` |  |
| `fotos` | text[] | no | `'{}'::text[]` |  |
| `orden` | integer | no | `0` |  |
| `ejemplo` | boolean | no | `false` |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `actualizado_en` | timestamp with time zone | no | `now()` |  |

### `planos`

Planos subidos y calibrados (campus, edificio, planta, evacuación, accesibilidad). Versionado.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `version_id` | uuid | no |  |  |
| `id` | uuid | no | `gen_random_uuid()` |  |
| `tipo` | tipo_plano | no |  |  |
| `nombre` | text | no |  |  |
| `edificio_codigo` | text | sí |  |  |
| `piso` | smallint | sí |  |  |
| `imagen_path` | text | no |  |  |
| `miniatura_path` | text | sí |  |  |
| `formato` | text | no | `'webp'::text` |  |
| `ancho_px` | integer | no |  |  |
| `alto_px` | integer | no |  |  |
| `tamano_bytes` | integer | no | `0` |  |
| `recorte` | jsonb | sí |  |  |
| `rotacion_grados` | real | no | `0` |  |
| `calibracion` | jsonb | sí |  |  |
| `transformacion` | jsonb | sí |  | Afín {a,b,c,d,e,f}: x = a·u + c·v + e; y = b·u + d·v + f (u,v = px de la imagen). |
| `opacidad` | real | no | `1` |  |
| `visible_por_defecto` | boolean | no | `false` |  |
| `orden` | integer | no | `0` |  |
| `ejemplo` | boolean | no | `false` |  |
| `creado_por` | uuid | sí |  |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `actualizado_en` | timestamp with time zone | no | `now()` |  |

### `pois`

Puntos de interés: baños, agua, DEA, extintores, salidas de emergencia, puntos de reunión… Versionado.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `version_id` | uuid | no |  |  |
| `id` | uuid | no | `gen_random_uuid()` |  |
| `tipo` | tipo_poi | no |  |  |
| `nombre` | text | no | `''::text` |  |
| `descripcion` | text | no | `''::text` |  |
| `x` | double precision | no |  |  |
| `y` | double precision | no |  |  |
| `piso` | smallint | no | `1` |  |
| `edificio_codigo` | text | sí |  |  |
| `accesible` | boolean | no | `true` |  |
| `ejemplo` | boolean | no | `false` |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `actualizado_en` | timestamp with time zone | no | `now()` |  |

### `puntos_salida`

Puntos de partida: kioscos, letreros QR, entradas y puntos manuales, con orientación. Versionado.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `version_id` | uuid | no |  |  |
| `codigo` | text | no |  |  |
| `nombre` | text | no |  |  |
| `descripcion` | text | no | `''::text` |  |
| `tipo` | tipo_punto_salida | no | `'manual'::tipo_punto_salida` |  |
| `nodo_id` | uuid | no |  |  |
| `orientacion` | double precision | no | `0` | Grados en sentido horario desde el norte (0 = norte, 90 = este): hacia dónde mira la pantalla. |
| `piso` | smallint | no | `1` |  |
| `activo` | boolean | no | `true` |  |
| `orden` | integer | no | `0` |  |
| `ejemplo` | boolean | no | `false` |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |
| `actualizado_en` | timestamp with time zone | no | `now()` |  |

### `roles`

Roles por campus: superadmin, editor_mapas, editor_contenido, solo_lectura.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |  |
| `usuario_id` | uuid | no |  |  |
| `campus_id` | uuid | sí |  |  |
| `rol` | rol_app | no |  |  |
| `invitado_por` | uuid | sí |  |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |

### `rutas_compartidas`

Rutas del QR «Llevar en mi celular»: código corto, snapshot y expiración. Sin datos personales. Solo vía funciones.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `id` | uuid | no | `gen_random_uuid()` |  |
| `campus_id` | uuid | no |  |  |
| `codigo` | text | no | `codigo_aleatorio(8)` |  |
| `version_id` | uuid | sí |  |  |
| `version_numero` | integer | no |  |  |
| `desde` | jsonb | no |  |  |
| `destinos` | jsonb | no |  |  |
| `opciones` | jsonb | no | `'{}'::jsonb` |  |
| `snapshot` | jsonb | no |  | Ruta calculada (polilínea, pasos, metros, minutos): sigue sirviendo aunque el mapa cambie. |
| `creada_en` | timestamp with time zone | no | `now()` |  |
| `expira_en` | timestamp with time zone | no | `(now() + '24:00:00'::interval)` |  |
| `accesos` | integer | no | `0` |  |

### `sinonimos`

Sinónimos de búsqueda normalizados (término → alternativa). Versionado.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `version_id` | uuid | no |  |  |
| `termino` | text | no |  |  |
| `alternativa` | text | no |  |  |
| `ejemplo` | boolean | no | `false` |  |
| `creado_en` | timestamp with time zone | no | `now()` |  |

### `textos`

Textos institucionales por clave e idioma (acerca, misión, visión…). Versionado.

| Columna | Tipo | Nulo | Por defecto | Notas |
|---|---|---|---|---|
| `campus_id` | uuid | no |  |  |
| `version_id` | uuid | no |  |  |
| `clave` | text | no |  |  |
| `idioma` | text | no | `'es'::text` |  |
| `valor` | jsonb | no |  | string, arreglo de strings u objeto, según la clave. |
| `ejemplo` | boolean | no | `false` |  |
| `actualizado_en` | timestamp with time zone | no | `now()` |  |

## Tipos enumerados

| Tipo | Valores |
|---|---|
| `categoria_busqueda` | edificio · espacio · profesor · administrativo · carrera · extraescolar |
| `estado_version` | borrador · publicada · archivada |
| `rol_app` | superadmin · editor_mapas · editor_contenido · solo_lectura |
| `tipo_nodo` | camino · acceso · puerta · escalera · elevador · rampa · entrada |
| `tipo_plano` | campus · edificio · planta · evacuacion · accesibilidad |
| `tipo_poi` | bano · agua · dea · extintor · salida_emergencia · punto_reunion · cajero · estacionamiento_accesible |
| `tipo_punto_salida` | kiosco · letrero_qr · entrada · manual |

## Funciones documentadas

| Función | Qué hace |
|---|---|
| `buscar_entidades(p_campus_slug text, p_q text, p_categorias categoria_busqueda[], p_max integer, p_version uuid)` | Búsqueda del campus (versión publicada por defecto). Exacta con la puntuación del original + aproximada (pg_trgm). |
| `consumir_limite(p_clave text, p_max integer, p_ventana interval)` | Límite de tasa por ventana; devuelve false al excederse. |
| `crear_ruta_compartida(p_campus_slug text, p_desde jsonb, p_destinos jsonb, p_opciones jsonb, p_snapshot jsonb, p_clave_limite text, p_horas integer)` | Crea el enlace corto de una ruta (solo servidor; aplica límite de tasa). |
| `f_normalizar(texto text)` | Minúsculas y sin acentos: base de la búsqueda y de los sinónimos. |
| `f_unaccent(texto text)` | unaccent() inmutable (apto para índices y columnas generadas). |
| `mapa_borrador(p_campus uuid)` | Snapshot JSON del borrador (solo roles de edición o lectura). |
| `mapa_publicado(p_campus_slug text)` | Snapshot JSON completo del mapa publicado de un campus (una sola petición). |
| `obtener_ruta_compartida(p_codigo text)` | Devuelve el snapshot de una ruta por código si no ha expirado. |
| `publicar_mapa(p_campus uuid, p_notas text, p_forzar boolean)` | Publica el borrador: lo vuelve inmutable, archiva la versión anterior y crea un borrador nuevo. |
| `purgar_datos_caducados()` | Mantenimiento: borra rutas, límites, comandos y analítica caducados. |
| `restaurar_version(p_campus uuid, p_version uuid, p_notas text, p_descartar_borrador boolean)` | Reversión en un clic: publica una copia de una versión anterior. |

## Políticas RLS (matriz de permisos)

| Tabla | Política | Comando | Roles |
|---|---|---|---|
| `ajustes` | admin_ajustes_delete | DELETE | authenticated |
| `ajustes` | admin_ajustes_insert | INSERT | authenticated |
| `ajustes` | admin_ajustes_update | UPDATE | authenticated |
| `ajustes` | lectura_editores | SELECT | authenticated |
| `ajustes` | lectura_publica | SELECT | anon, authenticated |
| `arboles` | escritura_delete | DELETE | authenticated |
| `arboles` | escritura_insert | INSERT | authenticated |
| `arboles` | escritura_update | UPDATE | authenticated |
| `arboles` | lectura_editores | SELECT | authenticated |
| `arboles` | lectura_publica | SELECT | anon, authenticated |
| `auditoria` | lectura_superadmin | SELECT | authenticated |
| `avisos` | escritura_delete | DELETE | authenticated |
| `avisos` | escritura_insert | INSERT | authenticated |
| `avisos` | escritura_update | UPDATE | authenticated |
| `avisos` | lectura_editores | SELECT | authenticated |
| `avisos` | lectura_publica | SELECT | anon, authenticated |
| `campus` | edicion_editores | UPDATE | authenticated |
| `campus` | lectura_publica | SELECT | anon, authenticated |
| `carrera_lugares` | escritura_delete | DELETE | authenticated |
| `carrera_lugares` | escritura_insert | INSERT | authenticated |
| `carrera_lugares` | escritura_update | UPDATE | authenticated |
| `carrera_lugares` | lectura_editores | SELECT | authenticated |
| `carrera_lugares` | lectura_publica | SELECT | anon, authenticated |
| `carreras` | escritura_delete | DELETE | authenticated |
| `carreras` | escritura_insert | INSERT | authenticated |
| `carreras` | escritura_update | UPDATE | authenticated |
| `carreras` | lectura_editores | SELECT | authenticated |
| `carreras` | lectura_publica | SELECT | anon, authenticated |
| `comandos_kiosco` | escritura_delete | DELETE | authenticated |
| `comandos_kiosco` | escritura_insert | INSERT | authenticated |
| `comandos_kiosco` | escritura_update | UPDATE | authenticated |
| `comandos_kiosco` | lectura_publica | SELECT | anon, authenticated |
| `comentarios` | gestion_editores | UPDATE | authenticated |
| `comentarios` | lectura_editores | SELECT | authenticated |
| `edificios` | escritura_delete | DELETE | authenticated |
| `edificios` | escritura_insert | INSERT | authenticated |
| `edificios` | escritura_update | UPDATE | authenticated |
| `edificios` | lectura_editores | SELECT | authenticated |
| `edificios` | lectura_publica | SELECT | anon, authenticated |
| `espacios` | escritura_delete | DELETE | authenticated |
| `espacios` | escritura_insert | INSERT | authenticated |
| `espacios` | escritura_update | UPDATE | authenticated |
| `espacios` | lectura_editores | SELECT | authenticated |
| `espacios` | lectura_publica | SELECT | anon, authenticated |
| `eventos_analitica` | lectura_editores | SELECT | authenticated |
| `extraescolares` | escritura_delete | DELETE | authenticated |
| `extraescolares` | escritura_insert | INSERT | authenticated |
| `extraescolares` | escritura_update | UPDATE | authenticated |
| `extraescolares` | lectura_editores | SELECT | authenticated |
| `extraescolares` | lectura_publica | SELECT | anon, authenticated |
| `grafo_aristas` | escritura_delete | DELETE | authenticated |
| `grafo_aristas` | escritura_insert | INSERT | authenticated |
| `grafo_aristas` | escritura_update | UPDATE | authenticated |
| `grafo_aristas` | lectura_editores | SELECT | authenticated |
| `grafo_aristas` | lectura_publica | SELECT | anon, authenticated |
| `grafo_nodos` | escritura_delete | DELETE | authenticated |
| `grafo_nodos` | escritura_insert | INSERT | authenticated |
| `grafo_nodos` | escritura_update | UPDATE | authenticated |
| `grafo_nodos` | lectura_editores | SELECT | authenticated |
| `grafo_nodos` | lectura_publica | SELECT | anon, authenticated |
| `kioscos_estado` | edicion_editores | UPDATE | authenticated |
| `kioscos_estado` | lectura_editores | SELECT | authenticated |
| `mapa_versiones` | edicion_borrador | UPDATE | authenticated |
| `mapa_versiones` | lectura_editores | SELECT | authenticated |
| `perfiles` | edicion_propia | UPDATE | authenticated |
| `perfiles` | lectura_propia | SELECT | authenticated |
| `personal` | escritura_delete | DELETE | authenticated |
| `personal` | escritura_insert | INSERT | authenticated |
| `personal` | escritura_update | UPDATE | authenticated |
| `personal` | lectura_editores | SELECT | authenticated |
| `personal` | lectura_publica | SELECT | anon, authenticated |
| `planos` | escritura_delete | DELETE | authenticated |
| `planos` | escritura_insert | INSERT | authenticated |
| `planos` | escritura_update | UPDATE | authenticated |
| `planos` | lectura_editores | SELECT | authenticated |
| `planos` | lectura_publica | SELECT | anon, authenticated |
| `pois` | escritura_delete | DELETE | authenticated |
| `pois` | escritura_insert | INSERT | authenticated |
| `pois` | escritura_update | UPDATE | authenticated |
| `pois` | lectura_editores | SELECT | authenticated |
| `pois` | lectura_publica | SELECT | anon, authenticated |
| `puntos_salida` | escritura_delete | DELETE | authenticated |
| `puntos_salida` | escritura_insert | INSERT | authenticated |
| `puntos_salida` | escritura_update | UPDATE | authenticated |
| `puntos_salida` | lectura_editores | SELECT | authenticated |
| `puntos_salida` | lectura_publica | SELECT | anon, authenticated |
| `roles` | admin_roles_delete | DELETE | authenticated |
| `roles` | admin_roles_insert | INSERT | authenticated |
| `roles` | admin_roles_update | UPDATE | authenticated |
| `roles` | lectura_roles | SELECT | authenticated |
| `sinonimos` | escritura_delete | DELETE | authenticated |
| `sinonimos` | escritura_insert | INSERT | authenticated |
| `sinonimos` | escritura_update | UPDATE | authenticated |
| `sinonimos` | lectura_editores | SELECT | authenticated |
| `sinonimos` | lectura_publica | SELECT | anon, authenticated |
| `textos` | escritura_delete | DELETE | authenticated |
| `textos` | escritura_insert | INSERT | authenticated |
| `textos` | escritura_update | UPDATE | authenticated |
| `textos` | lectura_editores | SELECT | authenticated |
| `textos` | lectura_publica | SELECT | anon, authenticated |
