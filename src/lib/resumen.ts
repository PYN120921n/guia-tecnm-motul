import { entornoPublico, supabaseConfigurado } from "@/lib/entorno";
import { crearClientePublico } from "@/lib/supabase/cliente-publico";
import { obtenerMapaPublicado } from "@/lib/supabase/mapa";
import { resumenCompletitud, type FilaCompletitud } from "@/modules/datos";

export type ResumenMapa =
  | { estado: "sin_configurar" }
  | { estado: "sin_mapa"; campusSlug: string }
  | { estado: "error"; mensaje: string }
  | {
      estado: "ok";
      campus: string;
      version: number;
      publicadaEn: string | null;
      completitud: FilaCompletitud[];
      grafo: { nodos: number; aristas: number; arboles: number };
    };

/** Resumen del mapa publicado para el tablero de estado (Sprint 1). Solo servidor. */
export async function obtenerResumenMapa(): Promise<ResumenMapa> {
  const entorno = entornoPublico();
  if (!supabaseConfigurado(entorno)) return { estado: "sin_configurar" };
  const cliente = crearClientePublico();
  if (!cliente) return { estado: "sin_configurar" };
  try {
    const mapa = await obtenerMapaPublicado(cliente, entorno.campusSlug);
    if (!mapa) return { estado: "sin_mapa", campusSlug: entorno.campusSlug };
    return {
      estado: "ok",
      campus: mapa.campus.nombre,
      version: mapa.version.numero,
      publicadaEn: mapa.version.publicada_en,
      completitud: resumenCompletitud(mapa),
      grafo: { nodos: mapa.grafo.nodos.length, aristas: mapa.grafo.aristas.length, arboles: mapa.arboles.length },
    };
  } catch (e) {
    return { estado: "error", mensaje: e instanceof Error ? e.message : String(e) };
  }
}
