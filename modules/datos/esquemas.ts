import { z } from "zod";

/**
 * Esquemas del contenido del mapa. Reflejan el JSON de la función SQL
 * public.mapa_publicado() (columnas del esquema, sin version_id/campus_id).
 * Coordenadas: unidades del croquis base (x este, y sur).
 */

export const PoligonoSchema = z.array(z.tuple([z.number(), z.number()])).min(3);
export type Poligono = z.infer<typeof PoligonoSchema>;

const ColorHex = z.string().regex(/^#[0-9A-Fa-f]{6}$/);
const codigo = (max: number) => z.string().regex(new RegExp(`^[A-Za-z0-9_-]{1,${max}}$`));
const Fotos = z.array(z.string());

export const EdificioSchema = z.object({
  codigo: codigo(24),
  nombre: z.string().min(1),
  subtitulo: z.string(),
  tipo: z.string(),
  descripcion: z.string(),
  horario: z.string(),
  pisos: z.number().int().min(0).max(12),
  alto: z.number().min(0).max(400),
  color: ColorHex,
  poligono: PoligonoSchema,
  puerta_x: z.number(),
  puerta_y: z.number(),
  es_zona: z.boolean(),
  fotos: Fotos,
  orden: z.number().int(),
  ejemplo: z.boolean(),
});
export type Edificio = z.infer<typeof EdificioSchema>;

export const EspacioSchema = z.object({
  codigo: codigo(32),
  edificio_codigo: codigo(24),
  piso: z.number().int().min(1).max(12),
  nombre: z.string().min(1),
  etiqueta: z.string(),
  tipo: z.string(),
  ancho: z.number().positive(),
  descripcion: z.string(),
  horario: z.array(z.string()),
  poligono: PoligonoSchema.nullable(),
  fotos: Fotos,
  orden: z.number().int(),
  ejemplo: z.boolean(),
});
export type Espacio = z.infer<typeof EspacioSchema>;

export const CarreraSchema = z.object({
  codigo: codigo(24),
  nombre: z.string().min(1),
  siglas: z.string(),
  color: ColorHex,
  descripcion: z.string(),
  perfil: z.array(z.string()),
  datos: z.array(z.string()),
  logros: z.array(z.string()),
  escaparate: z.boolean(),
  fotos: Fotos,
  orden: z.number().int(),
  ejemplo: z.boolean(),
});
export type Carrera = z.infer<typeof CarreraSchema>;

export const CarreraLugarSchema = z.object({
  carrera_codigo: codigo(24),
  orden: z.number().int().min(0),
  espacio_codigo: codigo(32).nullable(),
  edificio_codigo: codigo(24).nullable(),
});
export type CarreraLugar = z.infer<typeof CarreraLugarSchema>;

export const CATEGORIAS_PERSONAL = ["Administrativo", "Profesor"] as const;

export const PersonalSchema = z.object({
  codigo: codigo(32),
  nombre: z.string().min(1),
  titular: z.string(),
  categoria: z.enum(CATEGORIAS_PERSONAL),
  puesto: z.string(),
  area: z.string(),
  espacio_codigo: codigo(32).nullable(),
  edificio_codigo: codigo(24).nullable(),
  carrera_codigo: codigo(24).nullable(),
  horario: z.string(),
  descripcion: z.string(),
  fotos: Fotos,
  orden: z.number().int(),
  ejemplo: z.boolean(),
});
export type Personal = z.infer<typeof PersonalSchema>;

export const ExtraescolarSchema = z.object({
  codigo: codigo(32),
  nombre: z.string().min(1),
  espacio_codigo: codigo(32).nullable(),
  edificio_codigo: codigo(24).nullable(),
  horario: z.string(),
  instructor: z.string(),
  descripcion: z.string(),
  fotos: Fotos,
  orden: z.number().int(),
  ejemplo: z.boolean(),
});
export type Extraescolar = z.infer<typeof ExtraescolarSchema>;

export const SinonimoSchema = z.object({
  termino: z.string().min(1),
  alternativa: z.string().min(1),
  ejemplo: z.boolean(),
});
export type Sinonimo = z.infer<typeof SinonimoSchema>;

export const TextoSchema = z.object({
  clave: z.string().regex(/^[a-z0-9_.]+$/),
  idioma: z.string().regex(/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/),
  valor: z.unknown(),
  ejemplo: z.boolean(),
});
export type Texto = z.infer<typeof TextoSchema>;

export const TIPOS_NODO = ["camino", "acceso", "puerta", "escalera", "elevador", "rampa", "entrada"] as const;
export type TipoNodo = (typeof TIPOS_NODO)[number];

export const NodoSchema = z.object({
  id: z.uuid(),
  x: z.number(),
  y: z.number(),
  piso: z.number().int().min(-2).max(12),
  tipo: z.enum(TIPOS_NODO),
  edificio_codigo: codigo(24).nullable(),
  etiqueta: z.string(),
  ejemplo: z.boolean(),
});
export type Nodo = z.infer<typeof NodoSchema>;

export const AristaSchema = z.object({
  id: z.uuid(),
  a: z.uuid(),
  b: z.uuid(),
  costo: z.number().positive(),
  accesible: z.boolean(),
  techada: z.boolean(),
});
export type Arista = z.infer<typeof AristaSchema>;

export const TIPOS_PUNTO_SALIDA = ["kiosco", "letrero_qr", "entrada", "manual"] as const;

export const PuntoSalidaSchema = z.object({
  codigo: codigo(32),
  nombre: z.string().min(1),
  descripcion: z.string(),
  tipo: z.enum(TIPOS_PUNTO_SALIDA),
  nodo_id: z.uuid(),
  /** Grados en sentido horario desde el norte (0 = norte, 90 = este). */
  orientacion: z.number().min(0).lt(360),
  piso: z.number().int().min(-2).max(12),
  activo: z.boolean(),
  orden: z.number().int(),
  ejemplo: z.boolean(),
});
export type PuntoSalida = z.infer<typeof PuntoSalidaSchema>;

export const TIPOS_POI = [
  "bano",
  "agua",
  "dea",
  "extintor",
  "salida_emergencia",
  "punto_reunion",
  "cajero",
  "estacionamiento_accesible",
] as const;

export const PoiSchema = z.object({
  id: z.uuid(),
  tipo: z.enum(TIPOS_POI),
  nombre: z.string(),
  descripcion: z.string(),
  x: z.number(),
  y: z.number(),
  piso: z.number().int().min(-2).max(12),
  edificio_codigo: codigo(24).nullable(),
  accesible: z.boolean(),
  ejemplo: z.boolean(),
});
export type Poi = z.infer<typeof PoiSchema>;

export const TIPOS_PLANO = ["campus", "edificio", "planta", "evacuacion", "accesibilidad"] as const;

export const TransformacionAfinSchema = z.object({
  a: z.number(),
  b: z.number(),
  c: z.number(),
  d: z.number(),
  e: z.number(),
  f: z.number(),
});
export type TransformacionAfin = z.infer<typeof TransformacionAfinSchema>;

export const PlanoSchema = z.object({
  id: z.uuid(),
  tipo: z.enum(TIPOS_PLANO),
  nombre: z.string().min(1),
  edificio_codigo: codigo(24).nullable(),
  piso: z.number().int().nullable(),
  imagen_path: z.string(),
  miniatura_path: z.string().nullable(),
  formato: z.string(),
  ancho_px: z.number().int().positive(),
  alto_px: z.number().int().positive(),
  tamano_bytes: z.number().int().min(0),
  recorte: z.unknown().nullable(),
  rotacion_grados: z.number(),
  calibracion: z.unknown().nullable(),
  transformacion: TransformacionAfinSchema.nullable(),
  opacidad: z.number().min(0).max(1),
  visible_por_defecto: z.boolean(),
  orden: z.number().int(),
  ejemplo: z.boolean(),
});
export type Plano = z.infer<typeof PlanoSchema>;

export const ArbolSchema = z.object({
  id: z.uuid(),
  x: z.number(),
  y: z.number(),
  r: z.number().positive(),
  tono: z.number().min(0).max(1),
});
export type Arbol = z.infer<typeof ArbolSchema>;

/** Contenido versionado del mapa (lo que se copia al publicar). */
export const ContenidoMapaSchema = z.object({
  edificios: z.array(EdificioSchema),
  espacios: z.array(EspacioSchema),
  carreras: z.array(CarreraSchema),
  carrera_lugares: z.array(CarreraLugarSchema),
  personal: z.array(PersonalSchema),
  extraescolares: z.array(ExtraescolarSchema),
  sinonimos: z.array(SinonimoSchema),
  textos: z.array(TextoSchema),
  grafo: z.object({ nodos: z.array(NodoSchema), aristas: z.array(AristaSchema) }),
  puntos_salida: z.array(PuntoSalidaSchema),
  pois: z.array(PoiSchema),
  planos: z.array(PlanoSchema),
  arboles: z.array(ArbolSchema),
});
export type ContenidoMapa = z.infer<typeof ContenidoMapaSchema>;

export const VersionMapaSchema = z.object({
  id: z.uuid(),
  numero: z.number().int().positive(),
  estado: z.enum(["borrador", "publicada", "archivada"]),
  publicada_en: z.string().nullable(),
  huella: z.string().nullable(),
  georreferencia: z.unknown().nullable(),
});

export const CampusPublicoSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  nombre: z.string(),
  nombre_corto: z.string(),
  institucion: z.string(),
  zona_horaria: z.string(),
  idioma_predeterminado: z.string(),
  idiomas: z.array(z.string()),
  mapa_ancho: z.number().positive(),
  mapa_alto: z.number().positive(),
  metros_por_unidad: z.number().positive(),
});

/** Respuesta de public.mapa_publicado(slug): versión + campus + contenido. */
export const MapaPublicadoSchema = ContenidoMapaSchema.extend({
  version: VersionMapaSchema,
  campus: CampusPublicoSchema,
});
export type MapaPublicado = z.infer<typeof MapaPublicadoSchema>;
