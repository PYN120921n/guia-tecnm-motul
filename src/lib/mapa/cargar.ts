import { promises as fs } from "node:fs";
import path from "node:path";
import { entornoPublico, supabaseConfigurado } from "@/lib/entorno";
import { crearClientePublico, type ClienteGuia } from "@/lib/supabase/cliente-publico";
import { obtenerMapaPublicado } from "@/lib/supabase/mapa";
import { MapaPublicadoSchema, type MapaPublicado } from "@/modules/datos";
import type { FuenteMapa } from "@/modules/escena/mundo";
import demo from "../../../public/mapa-demo.json";

/** Solo servidor. Decide de dónde sale el mapa que ve el visitante y dónde guarda lo que publica el administrador. */
export interface MapaCargado {
  fuente: FuenteMapa;
  mapa: MapaPublicado;
  ajustes: Record<string, unknown>;
}

const AJUSTES_DEMO: Record<string, unknown> = { "busqueda.incluir_profesores": false, "poncho.velocidad_unidades_s": 140 };

/** Carpeta de datos publicados desde el administrador (se crea sola; no se sube a git). */
export const carpetaRuntime = (): string => path.join(process.cwd(), "data", "runtime");
const archivoMapa = (): string => path.join(carpetaRuntime(), "mapa.json");

export async function leerMapaDeArchivo(): Promise<MapaPublicado | null> {
  let texto: string;
  try {
    texto = await fs.readFile(archivoMapa(), "utf8");
  } catch {
    return null;
  }
  const r = MapaPublicadoSchema.safeParse(JSON.parse(texto));
  if (!r.success) {
    console.error("data/runtime/mapa.json no es válido; se usa el mapa de demostración.", r.error.issues.slice(0, 3));
    return null;
  }
  return r.data;
}

/** Escritura atómica: se escribe un temporal y se renombra, así nunca se lee un archivo a medias. */
export async function guardarMapaEnArchivo(mapa: MapaPublicado): Promise<void> {
  await fs.mkdir(carpetaRuntime(), { recursive: true });
  const temporal = `${archivoMapa()}.${process.pid}.tmp`;
  await fs.writeFile(temporal, JSON.stringify(mapa), "utf8");
  await fs.rename(temporal, archivoMapa());
}

export async function borrarMapaDeArchivo(): Promise<void> {
  await fs.rm(archivoMapa(), { force: true });
}

export const mapaDemo = (): MapaPublicado => MapaPublicadoSchema.parse(demo);

async function leerAjustes(cliente: ClienteGuia, campusId: string): Promise<Record<string, unknown>> {
  const { data, error } = await cliente.from("ajustes").select("clave,valor").eq("campus_id", campusId).eq("publico", true);
  if (error || !data) return { ...AJUSTES_DEMO };
  return { ...AJUSTES_DEMO, ...Object.fromEntries(data.map((f) => [f.clave, f.valor])) };
}

/** Origen del almacenamiento de publicaciones: «supabase» si está configurado con la clave de servicio; si no, un archivo. */
export function almacenDePublicacion(): "supabase" | "archivo" {
  return supabaseConfigurado() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) ? "supabase" : "archivo";
}

/**
 * Mapa que se muestra a los visitantes. Prioridad: Supabase (si está configurado y hay un mapa publicado) →
 * archivo publicado desde el administrador → mapa de demostración incluido en public/mapa-demo.json.
 */
export async function cargarMapaServidor(): Promise<MapaCargado> {
  if (supabaseConfigurado()) {
    try {
      const cliente = crearClientePublico();
      if (cliente) {
        const mapa = await obtenerMapaPublicado(cliente, entornoPublico().campusSlug);
        if (mapa) return { fuente: "supabase", mapa, ajustes: await leerAjustes(cliente, mapa.campus.id) };
      }
    } catch (e) {
      console.error("Supabase no respondió; se usa el mapa local.", e);
    }
  }
  const archivo = await leerMapaDeArchivo();
  if (archivo) return { fuente: "archivo", mapa: archivo, ajustes: { ...AJUSTES_DEMO } };
  return { fuente: "demo", mapa: mapaDemo(), ajustes: { ...AJUSTES_DEMO } };
}
