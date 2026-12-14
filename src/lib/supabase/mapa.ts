import { MapaPublicadoSchema, type MapaPublicado } from "@/modules/datos";
import type { ClienteGuia } from "./cliente-publico";

/**
 * Descarga y valida el mapa publicado de un campus (una sola petición).
 * Devuelve null si el campus no existe o no tiene versión publicada.
 */
export async function obtenerMapaPublicado(cliente: ClienteGuia, campusSlug: string): Promise<MapaPublicado | null> {
  const { data, error } = await cliente.rpc("mapa_publicado", { p_campus_slug: campusSlug });
  if (error) throw new Error(`No se pudo leer el mapa publicado: ${error.message}`);
  if (data === null || data === undefined) return null;
  return MapaPublicadoSchema.parse(data);
}
