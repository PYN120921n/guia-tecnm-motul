import type { Arista, Nodo } from "@/modules/datos";

/** Grafo de caminos (Ruta.pde). Lógica pura: Dijkstra con montículo binario. */
export interface Grafo {
  nodos: Map<string, Nodo>;
  ady: Map<string, Array<{ a: string; costo: number }>>;
}

export function construirGrafo(nodos: readonly Nodo[], aristas: readonly Arista[]): Grafo {
  const mapa = new Map(nodos.map((n) => [n.id, n]));
  const ady = new Map<string, Array<{ a: string; costo: number }>>();
  for (const n of nodos) ady.set(n.id, []);
  for (const e of aristas) {
    const na = mapa.get(e.a);
    const nb = mapa.get(e.b);
    if (!na || !nb) continue;
    const costo = e.costo > 0 ? e.costo : Math.hypot(na.x - nb.x, na.y - nb.y) || 0.01;
    ady.get(e.a)!.push({ a: e.b, costo });
    ady.get(e.b)!.push({ a: e.a, costo });
  }
  return { nodos: mapa, ady };
}

export function nodoMasCercano(g: Grafo, x: number, y: number, filtro?: (n: Nodo) => boolean): Nodo | null {
  let mejor: Nodo | null = null;
  let dmin = Infinity;
  for (const n of g.nodos.values()) {
    if (filtro && !filtro(n)) continue;
    const d = (n.x - x) ** 2 + (n.y - y) ** 2;
    if (d < dmin) {
      dmin = d;
      mejor = n;
    }
  }
  return mejor;
}

/** Montículo mínimo de pares [prioridad, id]. */
class Monticulo {
  private a: Array<[number, string]> = [];
  get tamano(): number {
    return this.a.length;
  }
  meter(p: number, id: string): void {
    const a = this.a;
    a.push([p, id]);
    let i = a.length - 1;
    while (i > 0) {
      const padre = (i - 1) >> 1;
      if (a[padre]![0] <= a[i]![0]) break;
      [a[padre], a[i]] = [a[i]!, a[padre]!];
      i = padre;
    }
  }
  sacar(): [number, string] | undefined {
    const a = this.a;
    if (a.length === 0) return undefined;
    const tope = a[0]!;
    const ultimo = a.pop()!;
    if (a.length > 0) {
      a[0] = ultimo;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l]![0] < a[m]![0]) m = l;
        if (r < a.length && a[r]![0] < a[m]![0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i]!, a[m]!];
        i = m;
      }
    }
    return tope;
  }
}

/** Camino más corto entre dos nodos (ids en orden) o null si no hay conexión. */
export function rutaMasCorta(g: Grafo, desde: string, hasta: string): string[] | null {
  if (!g.nodos.has(desde) || !g.nodos.has(hasta)) return null;
  if (desde === hasta) return [desde];
  const dist = new Map<string, number>([[desde, 0]]);
  const previo = new Map<string, string>();
  const cola = new Monticulo();
  cola.meter(0, desde);
  const listos = new Set<string>();
  while (cola.tamano > 0) {
    const [d, u] = cola.sacar()!;
    if (listos.has(u)) continue;
    listos.add(u);
    if (u === hasta) break;
    for (const { a, costo } of g.ady.get(u) ?? []) {
      const nd = d + costo;
      if (nd < (dist.get(a) ?? Infinity)) {
        dist.set(a, nd);
        previo.set(a, u);
        cola.meter(nd, a);
      }
    }
  }
  if (!previo.has(hasta)) return null;
  const camino = [hasta];
  while (camino[0] !== desde) camino.unshift(previo.get(camino[0]!)!);
  return camino;
}
