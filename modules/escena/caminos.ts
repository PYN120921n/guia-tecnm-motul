import type { Arista, Nodo } from "@/modules/datos";

/** Segmentos de los caminos que se dibujan a partir del grafo: solo planta baja y sin escaleras ni elevadores. */
export function segmentosDeCaminos(nodos: readonly Nodo[], aristas: readonly Arista[]): Array<[number, number, number, number]> {
  const porId = new Map(nodos.map((n) => [n.id, n]));
  const sale: Array<[number, number, number, number]> = [];
  for (const e of aristas) {
    const a = porId.get(e.a);
    const b = porId.get(e.b);
    if (!a || !b) continue;
    if (a.piso > 1 || b.piso > 1) continue;
    if (a.tipo === "escalera" || b.tipo === "escalera" || a.tipo === "elevador" || b.tipo === "elevador") continue;
    sale.push([a.x, a.y, b.x, b.y]);
  }
  return sale;
}
