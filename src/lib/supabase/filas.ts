import type { ContenidoMapa } from "@/modules/datos";
import type { Database, Json } from "./database.types";

export type Tabla = keyof Database["public"]["Tables"];

/** Convierte el contenido en filas de la base (campus_id + version_id) por tabla, en orden de dependencia. */
export function filasDeContenido(c: ContenidoMapa, campusId: string, versionId: string): Array<[Tabla, object[]]> {
  const base = { campus_id: campusId, version_id: versionId };
  const con = <T extends object>(filas: readonly T[]) => filas.map((f) => ({ ...base, ...f }));
  return [
    [
      "edificios",
      c.edificios.map((e) => {
        const fila: Record<string, unknown> = { ...base, ...e };
        delete fila["es_zona"]; // columna generada: la calcula la base de datos
        return fila;
      }),
    ],
    ["espacios", con(c.espacios)],
    ["carreras", con(c.carreras)],
    ["personal", con(c.personal)],
    ["carrera_lugares", con(c.carrera_lugares)],
    ["extraescolares", con(c.extraescolares)],
    ["sinonimos", con(c.sinonimos)],
    ["textos", c.textos.map((t) => ({ ...base, ...t, valor: t.valor as NonNullable<Json> }))],
    ["grafo_nodos", con(c.grafo.nodos)],
    ["grafo_aristas", con(c.grafo.aristas)],
    ["puntos_salida", con(c.puntos_salida)],
    ["pois", con(c.pois)],
    ["planos", con(c.planos)],
    ["arboles", con(c.arboles)],
  ];
}
