import type { Poligono } from "./esquemas";

/** Geometría 2D pura (sin React ni Three.js). Unidades del croquis; x este, y sur. */

export type Punto = readonly [number, number];

export interface Limites {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** Área con signo (fórmula del zapato, ×0.5). Equivale a Datos.areaFirmada(). */
export function areaFirmada(p: Poligono): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x0, y0] = p[i]!;
    const [x1, y1] = p[(i + 1) % p.length]!;
    a += x0 * y1 - x1 * y0;
  }
  return a * 0.5;
}

export function limites(p: Poligono): Limites {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of p) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { minX, minY, maxX, maxY };
}

/** Promedio de vértices (como Edificio.cx / cy del original). */
export function centroideVertices(p: Poligono): Punto {
  let cx = 0;
  let cy = 0;
  for (const [x, y] of p) {
    cx += x / p.length;
    cy += y / p.length;
  }
  return [cx, cy];
}

/**
 * ¿Rectángulo alineado a los ejes? 4 vértices y cada lado es horizontal o vertical
 * (tolerancia 0.6, igual que Edificio.esRect del original). Solo estos edificios tienen interior.
 */
export function esRectangulo(p: Poligono, tolerancia = 0.6): boolean {
  if (p.length !== 4) return false;
  for (let i = 0; i < 4; i++) {
    const [x0, y0] = p[i]!;
    const [x1, y1] = p[(i + 1) % 4]!;
    if (Math.abs(x0 - x1) > tolerancia && Math.abs(y0 - y1) > tolerancia) return false;
  }
  return true;
}

export function distanciaPuntoSegmento(p: Punto, a: Punto, b: Punto): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/** Distancia del punto al borde del polígono. */
export function distanciaAlBorde(p: Punto, poligono: Poligono): number {
  let mejor = Infinity;
  for (let i = 0; i < poligono.length; i++) {
    const d = distanciaPuntoSegmento(p, poligono[i]!, poligono[(i + 1) % poligono.length]!);
    if (d < mejor) mejor = d;
  }
  return mejor;
}

/** Punto dentro del polígono (regla par-impar). */
export function puntoEnPoligono(p: Punto, poligono: Poligono): boolean {
  let dentro = false;
  for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
    const [xi, yi] = poligono[i]!;
    const [xj, yj] = poligono[j]!;
    const cruza = yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi;
    if (cruza) dentro = !dentro;
  }
  return dentro;
}

function orientacion(a: Punto, b: Punto, c: Punto): number {
  const v = (b[1] - a[1]) * (c[0] - b[0]) - (b[0] - a[0]) * (c[1] - b[1]);
  return Math.abs(v) < 1e-9 ? 0 : v > 0 ? 1 : 2;
}

function enSegmento(a: Punto, b: Punto, c: Punto): boolean {
  return (
    Math.min(a[0], c[0]) <= b[0] + 1e-9 &&
    b[0] <= Math.max(a[0], c[0]) + 1e-9 &&
    Math.min(a[1], c[1]) <= b[1] + 1e-9 &&
    b[1] <= Math.max(a[1], c[1]) + 1e-9
  );
}

/** ¿Los segmentos p1-q1 y p2-q2 se intersecan (incluye tocarse)? */
export function segmentosSeCruzan(p1: Punto, q1: Punto, p2: Punto, q2: Punto): boolean {
  const o1 = orientacion(p1, q1, p2);
  const o2 = orientacion(p1, q1, q2);
  const o3 = orientacion(p2, q2, p1);
  const o4 = orientacion(p2, q2, q1);
  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && enSegmento(p1, p2, q1)) return true;
  if (o2 === 0 && enSegmento(p1, q2, q1)) return true;
  if (o3 === 0 && enSegmento(p2, p1, q2)) return true;
  if (o4 === 0 && enSegmento(p2, q1, q2)) return true;
  return false;
}

/** Polígono simple: ningún par de lados no adyacentes se cruza. */
export function esPoligonoSimple(p: Poligono): boolean {
  const n = p.length;
  if (n < 3) return false;
  for (let i = 0; i < n; i++) {
    const a1 = p[i]!;
    const a2 = p[(i + 1) % n]!;
    for (let j = i + 1; j < n; j++) {
      const adyacente = j === i + 1 || (i === 0 && j === n - 1);
      if (adyacente) continue;
      if (segmentosSeCruzan(a1, a2, p[j]!, p[(j + 1) % n]!)) return false;
    }
  }
  return true;
}
