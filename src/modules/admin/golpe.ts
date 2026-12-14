import { puntoMasCercanoEnBorde, type Pt } from "@/modules/datos";
import { esZonaPlana } from "./edicion";
import type { Doc, Seleccion } from "./store";

export type Golpe =
  | { tipo: "vertice"; codigo: string; i: number }
  | { tipo: "medio"; codigo: string; i: number }
  | { tipo: "nodo"; id: string }
  | { tipo: "arbol"; id: string }
  | { tipo: "edificio"; codigo: string }
  | null;

type P = [number, number];

export function puntoEnPoligono(p: Pt, poligono: readonly Pt[]): boolean {
  let dentro = false;
  for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
    const [xi, yi] = poligono[i]!;
    const [xj, yj] = poligono[j]!;
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

/**
 * ¿Qué hay bajo el puntero? `radio` es el radio de captura en unidades del mapa (ya dividido entre el zoom).
 * Prioridad: asas del edificio seleccionado → nodos → árboles → edificios (los más pequeños primero) → zonas.
 */
export function golpear(doc: Doc, sel: Seleccion, p: P, radio: number): Golpe {
  if (sel.tipo === "edificio") {
    const e = doc.edificios.find((x) => x.codigo === sel.codigo);
    if (e) {
      const n = e.poligono.length;
      for (let i = 0; i < n; i++) if (Math.hypot(e.poligono[i]![0] - p[0], e.poligono[i]![1] - p[1]) <= radio * 1.2) return { tipo: "vertice", codigo: e.codigo, i };
      for (let i = 0; i < n; i++) {
        const a = e.poligono[i]!;
        const b = e.poligono[(i + 1) % n]!;
        if (Math.hypot((a[0] + b[0]) / 2 - p[0], (a[1] + b[1]) / 2 - p[1]) <= radio * 0.9) return { tipo: "medio", codigo: e.codigo, i };
      }
    }
  }
  for (const nodo of doc.grafo.nodos) if (Math.hypot(nodo.x - p[0], nodo.y - p[1]) <= radio) return { tipo: "nodo", id: nodo.id };
  for (const a of doc.arboles) if (Math.hypot(a.x - p[0], a.y - p[1]) <= Math.max(a.r, radio * 0.8)) return { tipo: "arbol", id: a.id };
  const dentro = doc.edificios.filter((e) => puntoEnPoligono(p, e.poligono));
  if (dentro.length > 0) {
    // Los edificios altos van encima de las zonas; entre iguales, gana el de menor área aproximada.
    const area = (e: (typeof dentro)[number]) => {
      const xs = e.poligono.map((q) => q[0]);
      const ys = e.poligono.map((q) => q[1]);
      return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
    };
    dentro.sort((a, b) => Number(esZonaPlana(a.alto)) - Number(esZonaPlana(b.alto)) || area(a) - area(b));
    return { tipo: "edificio", codigo: dentro[0]!.codigo };
  }
  return null;
}

/** Ajusta el punto a un vértice o nodo cercano y, si no, a la rejilla. */
export function ajustarPunto(doc: Doc, p: P, radio: number, rejilla: number | null): P {
  let mejor: P | null = null;
  let dm = radio;
  for (const e of doc.edificios) {
    for (const v of e.poligono) {
      const d = Math.hypot(v[0] - p[0], v[1] - p[1]);
      if (d < dm) {
        dm = d;
        mejor = [v[0], v[1]];
      }
    }
  }
  for (const n of doc.grafo.nodos) {
    const d = Math.hypot(n.x - p[0], n.y - p[1]);
    if (d < dm) {
      dm = d;
      mejor = [n.x, n.y];
    }
  }
  if (mejor) return mejor;
  if (rejilla && rejilla > 0) return [Math.round(p[0] / rejilla) * rejilla, Math.round(p[1] / rejilla) * rejilla];
  return p;
}

export { puntoMasCercanoEnBorde };
