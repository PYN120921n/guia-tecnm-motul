import type { Poligono } from "@/modules/datos";
import { crearPrng, hashTexto } from "./prng";

/** Líneas de cajones y autos de los estacionamientos (Escena.planoEstac). Coordenadas del mapa. */
export interface PlanoEstacionamiento {
  /** Segmentos [x0, y0, x1, y1]. */
  segs: Array<[number, number, number, number]>;
  /** Autos [x, y, ángulo]. */
  autos: Array<[number, number, number]>;
}

type P = readonly [number, number];
const lerp = (a: P, b: P, t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function planoEstacionamiento(codigo: string, poligono: Poligono): PlanoEstacionamiento {
  const r: PlanoEstacionamiento = { segs: [], autos: [] };
  if (poligono.length < 4) return r;
  const [P0, P1, P2, P3] = [poligono[0]!, poligono[1]!, poligono[2]!, poligono[3]!];
  const tri = codigo === "ESTP";
  const s0 = tri ? 0.44 : 0.03;
  const s1 = tri ? 0.95 : 0.97;
  const L = dist(P0, P1);
  if (L < 1) return r;
  const ds = 10.5 / L;
  const rnd = crearPrng(hashTexto(codigo));
  let ant1: P | null = null;
  let ant2: P | null = null;
  for (let s = s0; s <= s1 + 1e-4; s += ds) {
    const A = lerp(P0, P1, s);
    const B = tri ? lerp(P0, P3, s) : lerp(P3, P2, s);
    const w = dist(A, B);
    if (w < 1) continue;
    const td = 21 / w;
    const A2 = lerp(A, B, td);
    const B2 = lerp(B, A, td);
    r.segs.push([A[0], A[1], A2[0], A2[1]], [B[0], B[1], B2[0], B2[1]]);
    if (ant1 && ant2) {
      r.segs.push([ant1[0], ant1[1], A2[0], A2[1]], [ant2[0], ant2[1], B2[0], B2[1]]);
      const sm = s - ds * 0.5;
      const Am = lerp(P0, P1, sm);
      const Bm = tri ? lerp(P0, P3, sm) : lerp(P3, P2, sm);
      const tdm = 21 / Math.max(1, dist(Am, Bm));
      const ang = Math.atan2(Bm[1] - Am[1], Bm[0] - Am[0]);
      if (rnd() < 0.58) { const c = lerp(Am, Bm, tdm * 0.5); r.autos.push([c[0], c[1], ang]); }
      if (rnd() < 0.58) { const c = lerp(Am, Bm, 1 - tdm * 0.5); r.autos.push([c[0], c[1], ang]); }
    }
    ant1 = A2;
    ant2 = B2;
  }
  return r;
}

/** Rectángulo orientado de las canchas: centro (promedio de vértices), largo, ancho y ángulo. */
export function rectOrientado(poligono: Poligono): { cx: number; cy: number; largo: number; ancho: number; ang: number } {
  const [P0, P1, P2] = [poligono[0]!, poligono[1]!, poligono[2]!];
  const e0: P = [P1[0] - P0[0], P1[1] - P0[1]];
  const e1: P = [P2[0] - P1[0], P2[1] - P1[1]];
  const m0 = Math.hypot(e0[0], e0[1]);
  const m1 = Math.hypot(e1[0], e1[1]);
  const lg = m0 >= m1 ? e0 : e1;
  let cx = 0;
  let cy = 0;
  for (const [x, y] of poligono) { cx += x / poligono.length; cy += y / poligono.length; }
  return { cx, cy, largo: Math.max(m0, m1), ancho: Math.min(m0, m1), ang: Math.atan2(lg[1], lg[0]) };
}
