/** Curvas del recorrido: suavizado de Chaikin, remuestreo a paso fijo y consulta por distancia recorrida. */
export type P2 = [number, number];

export function chaikin(pts: readonly P2[], iteraciones: number): P2[] {
  let p: P2[] = pts.map((q) => [q[0], q[1]]);
  for (let k = 0; k < iteraciones; k++) {
    if (p.length < 3) break;
    const salida: P2[] = [p[0]!];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i]!;
      const b = p[i + 1]!;
      salida.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    salida.push(p[p.length - 1]!);
    p = salida;
  }
  return p;
}

export const longitudPolilinea = (pts: readonly P2[]): number => {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  return l;
};

/** Puntos equidistantes (paso `paso`), incluyendo siempre el primero y el último. */
export function remuestrear(pts: readonly P2[], paso: number): P2[] {
  if (pts.length < 2) return pts.map((q) => [q[0], q[1]]);
  const salida: P2[] = [[pts[0]![0], pts[0]![1]]];
  let acumulado = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l === 0) continue;
    let s = paso - acumulado;
    while (s <= l) {
      const t = s / l;
      salida.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      s += paso;
    }
    acumulado = (acumulado + l) % paso;
  }
  const ultimo = pts[pts.length - 1]!;
  const prev = salida[salida.length - 1]!;
  if (Math.hypot(ultimo[0] - prev[0], ultimo[1] - prev[1]) > 0.01) salida.push([ultimo[0], ultimo[1]]);
  return salida;
}

/** Polilínea con distancias acumuladas para ubicar a Poncho y la cinta según el avance. */
export class Polilinea {
  readonly puntos: readonly P2[];
  readonly acum: Float64Array;
  readonly largo: number;

  constructor(puntos: readonly P2[]) {
    this.puntos = puntos;
    this.acum = new Float64Array(puntos.length);
    for (let i = 1; i < puntos.length; i++) {
      this.acum[i] = this.acum[i - 1]! + Math.hypot(puntos[i]![0] - puntos[i - 1]![0], puntos[i]![1] - puntos[i - 1]![1]);
    }
    this.largo = puntos.length > 0 ? this.acum[puntos.length - 1]! : 0;
  }

  /** Posición y rumbo (radianes, plano del mapa) a `s` unidades del inicio. */
  puntoEn(s: number): { x: number; y: number; ang: number } {
    const n = this.puntos.length;
    if (n === 0) return { x: 0, y: 0, ang: 0 };
    if (n === 1) return { x: this.puntos[0]![0], y: this.puntos[0]![1], ang: 0 };
    const t = Math.min(this.largo, Math.max(0, s));
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.acum[mid]! <= t) lo = mid;
      else hi = mid;
    }
    const a = this.puntos[lo]!;
    const b = this.puntos[hi]!;
    const seg = this.acum[hi]! - this.acum[lo]!;
    const f = seg > 0 ? (t - this.acum[lo]!) / seg : 0;
    return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  }

  /** Rumbo suavizado: promedia unas unidades por delante para que Poncho no «vibre» en las esquinas. */
  rumboEn(s: number, ventana = 14): number {
    const a = this.puntoEn(Math.max(0, s - ventana * 0.25));
    const b = this.puntoEn(Math.min(this.largo, s + ventana));
    return Math.atan2(b.y - a.y, b.x - a.x);
  }
}
