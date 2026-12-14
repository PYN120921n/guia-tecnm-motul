import { MapaPublicadoSchema, type MapaPublicado } from "@/modules/datos";
import type { FuenteMapa } from "@/modules/escena/mundo";

export interface RespuestaMapa {
  fuente: FuenteMapa;
  mapa: MapaPublicado;
  ajustes: Record<string, unknown>;
}

/** Descarga el mapa publicado (GET /api/mapa) y lo valida con el mismo esquema que el servidor. */
export async function cargarMapa(): Promise<RespuestaMapa> {
  const r = await fetch("/api/mapa", { cache: "no-store" });
  if (!r.ok) throw new Error(`No se pudo cargar el mapa (${r.status}).`);
  const j = (await r.json()) as { fuente: FuenteMapa; mapa: unknown; ajustes?: Record<string, unknown> };
  return { fuente: j.fuente, mapa: MapaPublicadoSchema.parse(j.mapa), ajustes: j.ajustes ?? {} };
}
