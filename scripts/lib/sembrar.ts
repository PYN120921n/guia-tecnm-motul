import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json, TablesInsert } from "../../src/lib/supabase/database.types";
import { hayErrores, validarContenido, type Hallazgo } from "../../src/modules/datos";
import { importarOriginal } from "./leer-fuentes";
import { filasDeContenido } from "../../src/lib/supabase/filas";

type Cliente = SupabaseClient<Database>;
type Tabla = keyof Database["public"]["Tables"];

export class ErrorSembrado extends Error {
  constructor(
    mensaje: string,
    public readonly hallazgos: readonly Hallazgo[] = [],
  ) {
    super(mensaje);
    this.name = "ErrorSembrado";
  }
}

export const CAMPUS_ITSM = {
  slug: "itsm",
  nombre: "Instituto Tecnológico Superior de Motul",
  nombre_corto: "ITS Motul",
  institucion: "TecNM Campus Motul",
  zona_horaria: "America/Merida",
  idioma_predeterminado: "es",
  idiomas: ["es", "en"],
  mapa_ancho: 1600,
  mapa_alto: 838,
  metros_por_unidad: 0.25,
} as const;

/** Ajustes por defecto (no sobrescriben lo que el administrador ya cambió). */
export const AJUSTES_PREDETERMINADOS: ReadonlyArray<{ clave: string; valor: NonNullable<Json>; publico: boolean; descripcion: string }> = [
  { clave: "busqueda.incluir_profesores", valor: false, publico: true, descripcion: "Ofrecer a los docentes en el buscador (el original los excluye)." },
  { clave: "kiosco.inactividad_segundos", valor: 90, publico: true, descripcion: "Segundos sin tocar la pantalla antes del modo atracción." },
  { clave: "kiosco.aviso_sigues_ahi_segundos", valor: 15, publico: true, descripcion: "Cuenta regresiva del aviso «¿Sigues ahí?» antes de reiniciar el estado." },
  { clave: "kiosco.escala_ui", valor: 1, publico: true, descripcion: "Escala de la interfaz del kiosco (1 = automática)." },
  { clave: "kiosco.recarga_programada", valor: "03:30", publico: true, descripcion: "Hora local de la recarga programada en horario muerto." },
  { clave: "poncho.velocidad_unidades_s", valor: 140, publico: true, descripcion: "Velocidad de Poncho al guiar (unidades/segundo)." },
  { clave: "rutas.max_por_hora", valor: 20, publico: false, descripcion: "Rutas compartidas que puede crear una misma IP por hora." },
  { clave: "rutas.horas_vigencia", valor: 24, publico: false, descripcion: "Vigencia de los enlaces cortos /r/[código]." },
  { clave: "privacidad.retencion_analitica_dias", valor: 365, publico: false, descripcion: "Días que se conservan los eventos de analítica anónima." },
  { clave: "seguridad.exigir_mfa", valor: true, publico: false, descripcion: "Exigir MFA (aal2) a los administradores. Poner false solo en desarrollo." },
];

export interface OpcionesSembrado {
  campusSlug?: string;
  /** Publicar el borrador sembrado (por defecto sí). */
  publicar?: boolean;
  /** Reemplazar el borrador si el campus ya tiene versiones. */
  reemplazarBorrador?: boolean;
  /** Carpeta con los CSV (por defecto data/original). */
  dir?: string;
  log?: (mensaje: string) => void;
}

export interface ResultadoSembrado {
  campusId: string;
  omitido: boolean;
  versionBorradorId: string | null;
  versionPublicadaId: string | null;
  conteos: Record<string, number>;
  hallazgos: Hallazgo[];
}

function trozos<T>(lista: readonly T[], n: number): T[][] {
  const salida: T[][] = [];
  for (let i = 0; i < lista.length; i += n) salida.push(lista.slice(i, i + n));
  return salida;
}

async function insertar(cliente: Cliente, tabla: Tabla, filas: readonly object[]): Promise<void> {
  for (const lote of trozos(filas, 200)) {
    const { error } = await cliente.from(tabla).insert(lote as never);
    if (error) throw new ErrorSembrado(`${tabla}: ${error.message}`);
  }
}

export { filasDeContenido } from "../../src/lib/supabase/filas";

/**
 * Siembra un campus desde los CSV originales: campus → ajustes → borrador → contenido → (publicar).
 * Idempotente: si el campus ya tiene versiones no hace nada, salvo reemplazarBorrador.
 * Requiere un cliente con service_role.
 */
export async function sembrar(cliente: Cliente, opciones: OpcionesSembrado = {}): Promise<ResultadoSembrado> {
  const log = opciones.log ?? (() => undefined);
  const slug = opciones.campusSlug ?? CAMPUS_ITSM.slug;

  // 1) Importar y validar ANTES de tocar la base.
  const { contenido, hallazgos: deImportacion } = importarOriginal(slug, opciones.dir);
  const hallazgos = [...deImportacion, ...validarContenido(contenido)];
  if (hayErrores(hallazgos)) {
    throw new ErrorSembrado(`Los datos de origen tienen ${hallazgos.filter((h) => h.severidad === "error").length} error(es); no se siembra.`, hallazgos);
  }
  const conteos: Record<string, number> = Object.fromEntries(
    filasDeContenido(contenido, "x", "y").map(([tabla, filas]) => [tabla, filas.length]),
  );

  // 2) Campus.
  const campusFila: TablesInsert<"campus"> = { ...CAMPUS_ITSM, idiomas: [...CAMPUS_ITSM.idiomas], slug };
  const existente = await cliente.from("campus").select("id").eq("slug", slug).maybeSingle();
  if (existente.error) throw new ErrorSembrado(`campus: ${existente.error.message}`);
  let campusId = existente.data?.id;
  if (!campusId) {
    const creado = await cliente.from("campus").insert(campusFila).select("id").single();
    if (creado.error) throw new ErrorSembrado(`campus: ${creado.error.message}`);
    campusId = creado.data.id;
    log(`campus «${slug}» creado`);
  }

  // 3) Ajustes (sin pisar los existentes).
  const ajustes = await cliente
    .from("ajustes")
    .upsert(
      AJUSTES_PREDETERMINADOS.map((a) => ({ campus_id: campusId, ...a })),
      { onConflict: "campus_id,clave", ignoreDuplicates: true },
    );
  if (ajustes.error) throw new ErrorSembrado(`ajustes: ${ajustes.error.message}`);

  // 4) Versiones.
  const versiones = await cliente.from("mapa_versiones").select("id,numero,estado").eq("campus_id", campusId).order("numero");
  if (versiones.error) throw new ErrorSembrado(`mapa_versiones: ${versiones.error.message}`);
  const lista = versiones.data ?? [];
  if (lista.length > 0 && !opciones.reemplazarBorrador) {
    log("el campus ya tiene versiones: no se siembra (use reemplazarBorrador para reemplazar el borrador)");
    const pub = await cliente.from("campus").select("version_publicada_id").eq("id", campusId).single();
    return {
      campusId,
      omitido: true,
      versionBorradorId: lista.find((v) => v.estado === "borrador")?.id ?? null,
      versionPublicadaId: pub.data?.version_publicada_id ?? null,
      conteos,
      hallazgos,
    };
  }

  const borradorViejo = lista.find((v) => v.estado === "borrador");
  let numero = (lista.at(-1)?.numero ?? 0) + 1;
  if (borradorViejo) {
    numero = borradorViejo.numero;
    const del = await cliente.from("mapa_versiones").delete().eq("id", borradorViejo.id);
    if (del.error) throw new ErrorSembrado(`mapa_versiones: ${del.error.message}`);
    log(`borrador v${numero} anterior eliminado`);
  }
  const nueva = await cliente
    .from("mapa_versiones")
    .insert({ campus_id: campusId, numero, estado: "borrador", notas: "Semilla desde los CSV originales de ITSM_Guia3D" })
    .select("id")
    .single();
  if (nueva.error) throw new ErrorSembrado(`mapa_versiones: ${nueva.error.message}`);
  const versionId = nueva.data.id;

  // 5) Contenido.
  for (const [tabla, filas] of filasDeContenido(contenido, campusId, versionId)) {
    if (filas.length === 0) continue;
    await insertar(cliente, tabla, filas);
    log(`${tabla}: ${filas.length}`);
  }

  // 6) Publicar.
  let publicada: string | null = null;
  if (opciones.publicar ?? true) {
    const r = await cliente.rpc("publicar_mapa", {
      p_campus: campusId,
      p_notas: "Versión inicial sembrada desde los CSV originales",
      p_forzar: true,
    });
    if (r.error) throw new ErrorSembrado(`publicar_mapa: ${r.error.message}`);
    publicada = r.data;
    log(`mapa publicado (versión ${numero})`);
  }

  return { campusId, omitido: false, versionBorradorId: publicada ? null : versionId, versionPublicadaId: publicada, conteos, hallazgos };
}
