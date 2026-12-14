/**
 * Geometría 2D de apoyo para el editor, el trazado desde el croquis y las indicaciones de ruta.
 * Pura (sin React ni Three.js). Unidades del mapa; x este, y sur.
 */

export type Pt = readonly [number, number];

const dist = (a: Pt, b: Pt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Distancia perpendicular de p a la recta (a, b). */
function distRecta(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy);
  if (l === 0) return dist(p, a);
  return Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / l;
}

/** Douglas-Peucker sobre una polilínea abierta. Conserva siempre los extremos. */
export function douglasPeucker(pts: readonly Pt[], eps: number): Pt[] {
  if (pts.length <= 2) return [...pts];
  const mantener = new Uint8Array(pts.length);
  mantener[0] = 1;
  mantener[pts.length - 1] = 1;
  const pila: Array<[number, number]> = [[0, pts.length - 1]];
  while (pila.length > 0) {
    const [i, j] = pila.pop()!;
    let mejor = -1;
    let dmax = eps;
    for (let k = i + 1; k < j; k++) {
      const d = distRecta(pts[k]!, pts[i]!, pts[j]!);
      if (d > dmax) {
        dmax = d;
        mejor = k;
      }
    }
    if (mejor >= 0) {
      mantener[mejor] = 1;
      pila.push([i, mejor], [mejor, j]);
    }
  }
  return pts.filter((_, k) => mantener[k] === 1);
}

/** Douglas-Peucker para un contorno cerrado: parte el anillo por el par de puntos más alejado. */
export function douglasPeuckerCerrado(pts: readonly Pt[], eps: number): Pt[] {
  if (pts.length <= 3) return [...pts];
  let a = 0;
  let b = 0;
  let dmax = -1;
  // Aproximación lineal: el punto más lejano al primero y, desde él, el más lejano.
  let lejano = 0;
  for (let k = 1; k < pts.length; k++) {
    const d = dist(pts[0]!, pts[k]!);
    if (d > dmax) {
      dmax = d;
      lejano = k;
    }
  }
  a = 0;
  b = lejano;
  const mitad1 = pts.slice(a, b + 1);
  const mitad2 = [...pts.slice(b), pts[0]!];
  const s1 = douglasPeucker(mitad1, eps);
  const s2 = douglasPeucker(mitad2, eps);
  return [...s1.slice(0, -1), ...s2.slice(0, -1)];
}

/** Envolvente convexa (cadena monótona de Andrew). Devuelve los vértices en orden antihorario de la pantalla (x este, y sur → horario visual). */
export function envolventeConvexa(puntos: readonly Pt[]): Pt[] {
  const p = [...puntos].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length <= 2) return p;
  const cruz = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const inf: Pt[] = [];
  for (const q of p) {
    while (inf.length >= 2 && cruz(inf[inf.length - 2]!, inf[inf.length - 1]!, q) <= 0) inf.pop();
    inf.push(q);
  }
  const sup: Pt[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i]!;
    while (sup.length >= 2 && cruz(sup[sup.length - 2]!, sup[sup.length - 1]!, q) <= 0) sup.pop();
    sup.push(q);
  }
  inf.pop();
  sup.pop();
  return [...inf, ...sup];
}

export interface RectanguloOrientado {
  cx: number;
  cy: number;
  /** Lado a lo largo del ángulo `ang`. */
  largo: number;
  ancho: number;
  /** Radianes, en el plano del mapa. */
  ang: number;
  /** Cuatro esquinas, en orden. */
  esquinas: Array<[number, number]>;
}

/** Rectángulo de área mínima que contiene a la envolvente `hull` (calibres giratorios por fuerza bruta). */
export function rectanguloMinimo(hull: readonly Pt[]): RectanguloOrientado | null {
  if (hull.length < 3) return null;
  let mejor: RectanguloOrientado | null = null;
  let areaMejor = Infinity;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i]!;
    const b = hull[(i + 1) % hull.length]!;
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const c = Math.cos(-ang);
    const s = Math.sin(-ang);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const q of hull) {
      const x = (q[0] - a[0]) * c - (q[1] - a[1]) * s;
      const y = (q[0] - a[0]) * s + (q[1] - a[1]) * c;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const area = (maxX - minX) * (maxY - minY);
    if (area < areaMejor) {
      areaMejor = area;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const aMapa = (x: number, y: number): [number, number] => [a[0] + x * ca - y * sa, a[1] + x * sa + y * ca];
      const esquinas = [aMapa(minX, minY), aMapa(maxX, minY), aMapa(maxX, maxY), aMapa(minX, maxY)];
      const [cx, cy] = aMapa((minX + maxX) / 2, (minY + maxY) / 2);
      mejor = { cx, cy, largo: maxX - minX, ancho: maxY - minY, ang, esquinas };
    }
  }
  if (!mejor) return null;
  // Convención: el lado largo define el ángulo, normalizado a (−90°, 90°].
  if (mejor.ancho > mejor.largo) {
    const { largo, ancho } = mejor;
    mejor = { ...mejor, largo: ancho, ancho: largo, ang: mejor.ang + Math.PI / 2 };
  }
  let ang = mejor.ang;
  while (ang > Math.PI / 2) ang -= Math.PI;
  while (ang <= -Math.PI / 2) ang += Math.PI;
  return { ...mejor, ang };
}

export const areaAbsoluta = (p: readonly Pt[]): number => {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x0, y0] = p[i]!;
    const [x1, y1] = p[(i + 1) % p.length]!;
    a += x0 * y1 - x1 * y0;
  }
  return Math.abs(a) / 2;
};

export const perimetro = (p: readonly Pt[]): number => {
  let l = 0;
  for (let i = 0; i < p.length; i++) l += dist(p[i]!, p[(i + 1) % p.length]!);
  return l;
};

export function centroidePromedio(p: readonly Pt[]): [number, number] {
  let x = 0;
  let y = 0;
  for (const q of p) {
    x += q[0];
    y += q[1];
  }
  return [x / p.length, y / p.length];
}

export function rotarPunto(p: Pt, centro: Pt, ang: number): [number, number] {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const dx = p[0] - centro[0];
  const dy = p[1] - centro[1];
  return [centro[0] + dx * c - dy * s, centro[1] + dx * s + dy * c];
}

export function rotarPoligono(p: readonly Pt[], centro: Pt, ang: number): Array<[number, number]> {
  return p.map((q) => rotarPunto(q, centro, ang));
}

export function escalarPoligono(p: readonly Pt[], centro: Pt, k: number): Array<[number, number]> {
  return p.map((q) => [centro[0] + (q[0] - centro[0]) * k, centro[1] + (q[1] - centro[1]) * k]);
}

export function trasladarPoligono(p: readonly Pt[], dx: number, dy: number): Array<[number, number]> {
  return p.map((q) => [q[0] + dx, q[1] + dy]);
}

export interface PuntoEnBorde {
  punto: [number, number];
  /** Índice de la arista (de vértice i a i+1). */
  arista: number;
  /** Posición a lo largo de la arista, 0..1. */
  t: number;
  distancia: number;
}

/** Punto del borde del polígono más cercano a `p`. */
export function puntoMasCercanoEnBorde(p: Pt, poligono: readonly Pt[]): PuntoEnBorde {
  let mejor: PuntoEnBorde = { punto: [poligono[0]![0], poligono[0]![1]], arista: 0, t: 0, distancia: Infinity };
  const n = poligono.length;
  for (let i = 0; i < n; i++) {
    const a = poligono[i]!;
    const b = poligono[(i + 1) % n]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l2 = dx * dx + dy * dy;
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
    const q: [number, number] = [a[0] + t * dx, a[1] + t * dy];
    const d = dist(p, q);
    if (d < mejor.distancia) mejor = { punto: q, arista: i, t, distancia: d };
  }
  return mejor;
}

/** Quita vértices casi colineales (ángulo exterior menor que `tolGrados`) y duplicados consecutivos. */
export function limpiarVertices(poligono: readonly Pt[], tolGrados = 4, distMin = 0.5): Array<[number, number]> {
  let p: Array<[number, number]> = [];
  for (const q of poligono) {
    const ult = p[p.length - 1];
    if (!ult || dist(ult, q) > distMin) p.push([q[0], q[1]]);
  }
  if (p.length > 1 && dist(p[0]!, p[p.length - 1]!) <= distMin) p.pop();
  let cambio = true;
  while (cambio && p.length > 3) {
    cambio = false;
    for (let i = 0; i < p.length; i++) {
      const a = p[(i + p.length - 1) % p.length]!;
      const b = p[i]!;
      const c = p[(i + 1) % p.length]!;
      const ang1 = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const ang2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
      let d = Math.abs(ang2 - ang1);
      if (d > Math.PI) d = 2 * Math.PI - d;
      if ((d * 180) / Math.PI < tolGrados) {
        p = p.filter((_, k) => k !== i);
        cambio = true;
        break;
      }
    }
  }
  return p;
}

/** Orienta el polígono con área firmada positiva (antihoraria en ejes x/y), como los datos originales. */
export function orientarPositivo(p: ReadonlyArray<Pt>): Array<[number, number]> {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x0, y0] = p[i]!;
    const [x1, y1] = p[(i + 1) % p.length]!;
    a += x0 * y1 - x1 * y0;
  }
  const copia = p.map((q): [number, number] => [q[0], q[1]]);
  return a >= 0 ? copia : copia.reverse();
}

export const redondear = (n: number, decimales = 1): number => {
  const k = 10 ** decimales;
  return Math.round(n * k) / k;
};
