import type { MapaPublicado } from "@/modules/datos";
import type { ClienteGuia } from "./cliente-publico";
import { filasDeContenido, type Tabla } from "./filas";

export class ErrorPublicacion extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "ErrorPublicacion";
  }
}

const trozos = <T>(lista: readonly T[], n: number): T[][] => {
  const salida: T[][] = [];
  for (let i = 0; i < lista.length; i += n) salida.push(lista.slice(i, i + n));
  return salida;
};

async function insertar(cliente: ClienteGuia, tabla: Tabla, filas: readonly object[]): Promise<void> {
  for (const lote of trozos(filas, 200)) {
    const { error } = await cliente.from(tabla).insert(lote as never);
    if (error) throw new ErrorPublicacion(`${tabla}: ${error.message}`);
  }
}

/**
 * Publica en Supabase el mapa editado: reemplaza el borrador del campus por este contenido y lo publica
 * (rpc publicar_mapa). Solo servidor, con service_role. Misma secuencia que el sembrado inicial.
 */
export async function publicarEnSupabase(cliente: ClienteGuia, campusSlug: string, mapa: MapaPublicado, notas: string): Promise<{ numero: number }> {
  const campus = await cliente.from("campus").select("id").eq("slug", campusSlug).maybeSingle();
  if (campus.error) throw new ErrorPublicacion(`campus: ${campus.error.message}`);
  if (!campus.data) throw new ErrorPublicacion(`El campus «${campusSlug}» no existe en la base de datos. Siembra primero con «npm run db:seed».`);
  const campusId = campus.data.id;

  const dims = await cliente
    .from("campus")
    .update({ mapa_ancho: mapa.campus.mapa_ancho, mapa_alto: mapa.campus.mapa_alto, metros_por_unidad: mapa.campus.metros_por_unidad })
    .eq("id", campusId);
  if (dims.error) throw new ErrorPublicacion(`campus: ${dims.error.message}`);

  const versiones = await cliente.from("mapa_versiones").select("id,numero,estado").eq("campus_id", campusId).order("numero");
  if (versiones.error) throw new ErrorPublicacion(`mapa_versiones: ${versiones.error.message}`);
  const lista = versiones.data ?? [];
  const borrador = lista.find((v) => v.estado === "borrador");
  const numero = borrador ? borrador.numero : (lista.at(-1)?.numero ?? 0) + 1;
  if (borrador) {
    const del = await cliente.from("mapa_versiones").delete().eq("id", borrador.id);
    if (del.error) throw new ErrorPublicacion(`mapa_versiones: ${del.error.message}`);
  }
  const nueva = await cliente.from("mapa_versiones").insert({ campus_id: campusId, numero, estado: "borrador", notas }).select("id").single();
  if (nueva.error) throw new ErrorPublicacion(`mapa_versiones: ${nueva.error.message}`);

  for (const [tabla, filas] of filasDeContenido(mapa, campusId, nueva.data.id)) {
    if (filas.length > 0) await insertar(cliente, tabla, filas);
  }

  const r = await cliente.rpc("publicar_mapa", { p_campus: campusId, p_notas: notas, p_forzar: true });
  if (r.error) throw new ErrorPublicacion(`publicar_mapa: ${r.error.message}`);
  return { numero };
}
