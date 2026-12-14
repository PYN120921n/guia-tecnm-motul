import { METROS_POR_UNIDAD, RUTA_CHAIKIN_ITERACIONES, RUTA_REMUESTREO_PASO } from "@/modules/config";
import type { Indices } from "@/modules/datos";
import { chaikin, longitudPolilinea, remuestrear, type P2 } from "./curva";
import { nodoDeDestino, type DestinoRuta } from "./destino";
import { nodoMasCercano, rutaMasCorta, type Grafo } from "./grafo";
import { construirIndicaciones, minutosDeCamino, type Paso } from "./indicaciones";

export interface RutaPlan {
  destino: DestinoRuta;
  /** Puntos suavizados y equidistantes por los que camina Poncho y se dibuja la cinta. */
  puntos: P2[];
  pasos: Paso[];
  /** Longitud en unidades del mapa. */
  largo: number;
  metros: number;
  minutos: number;
}

export type ResultadoPlan = { ok: true; plan: RutaPlan } | { ok: false; motivo: "sin_origen" | "sin_destino" | "sin_camino" | "mismo_lugar" };

/** Planea el camino desde la entrada (o de un origen dado) hasta la puerta del destino. */
export function planearRuta(
  g: Grafo,
  idx: Pick<Indices, "entrada">,
  destino: DestinoRuta,
  metrosPorUnidad: number = METROS_POR_UNIDAD,
  origen: { x: number; y: number } | null = idx.entrada,
): ResultadoPlan {
  if (!origen) return { ok: false, motivo: "sin_origen" };
  const desde = nodoMasCercano(g, origen.x, origen.y, (n) => n.tipo === "entrada") ?? nodoMasCercano(g, origen.x, origen.y);
  const hasta = nodoDeDestino(g, destino);
  if (!desde) return { ok: false, motivo: "sin_origen" };
  if (!hasta) return { ok: false, motivo: "sin_destino" };
  const ids = rutaMasCorta(g, desde.id, hasta);
  if (!ids) return { ok: false, motivo: "sin_camino" };

  const base: P2[] = [[origen.x, origen.y]];
  for (const id of ids) {
    const n = g.nodos.get(id)!;
    const ult = base[base.length - 1]!;
    if (Math.hypot(n.x - ult[0], n.y - ult[1]) > 0.5) base.push([n.x, n.y]);
  }
  const ult = base[base.length - 1]!;
  if (Math.hypot(destino.x - ult[0], destino.y - ult[1]) > 0.5) base.push([destino.x, destino.y]);
  if (base.length < 2 || longitudPolilinea(base) < 6) return { ok: false, motivo: "mismo_lugar" };

  const puntos = remuestrear(chaikin(base, RUTA_CHAIKIN_ITERACIONES), RUTA_REMUESTREO_PASO);
  const largo = longitudPolilinea(puntos);
  const metros = largo * metrosPorUnidad;
  return {
    ok: true,
    plan: { destino, puntos, pasos: construirIndicaciones(base, metrosPorUnidad), largo, metros, minutos: minutosDeCamino(metros) },
  };
}
