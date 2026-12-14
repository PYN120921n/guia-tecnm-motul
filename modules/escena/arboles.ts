import type { Arbol } from "@/modules/datos";
import { aleatorioEn, crearPrng } from "./prng";

/** Instancias de árboles (Escena.construirArboles): tronco + 3 lóbulos elipsoidales por árbol. */
export interface InstanciaArbol {
  x: number;
  y: number;
  /** Cota del centro (z, arriba). */
  z: number;
  sx: number;
  sy: number;
  sz: number;
  /** sRGB 0–1. */
  color: [number, number, number];
}

const OSCURO: readonly [number, number, number] = [44, 116, 62];
const CLARO: readonly [number, number, number] = [104, 174, 86];
const TRONCO: readonly [number, number, number] = [112, 84, 60];

const mezcla = (a: readonly [number, number, number], b: readonly [number, number, number], t: number): [number, number, number] => {
  const k = Math.min(1, Math.max(0, t));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
const norm = (c: readonly [number, number, number]): [number, number, number] => [c[0] / 255, c[1] / 255, c[2] / 255];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function datosArboles(arboles: readonly Arbol[], dim: { ancho: number; alto: number }): { troncos: InstanciaArbol[]; lobulos: InstanciaArbol[] } {
  const rnd = crearPrng(3);
  const troncos: InstanciaArbol[] = [];
  const lobulos: InstanciaArbol[] = [];
  for (const t of arboles) {
    if (t.x < 0 || t.y < 0 || t.x > dim.ancho || t.y > dim.alto) continue;
    const rr = t.r;
    const th = clamp(rr * 0.45, 5, 13);
    const tr = clamp(rr * 0.09, 1.2, 2.6);
    const rx = rr * 0.92;
    const rz = Math.min(rr * 0.62, 22);
    const base = mezcla(OSCURO, CLARO, t.tono * 0.8 + aleatorioEn(rnd, -0.1, 0.1));
    troncos.push({ x: t.x, y: t.y, z: th / 2, sx: tr, sy: tr, sz: th, color: norm(TRONCO) });
    lobulos.push({ x: t.x, y: t.y, z: th + rz * 0.85, sx: rx, sy: rx, sz: rz, color: norm(base) });
    lobulos.push({ x: t.x + rx * 0.38, y: t.y - rx * 0.2, z: th + rz * 0.55, sx: rx * 0.62, sy: rx * 0.62, sz: rz * 0.7, color: norm(base) });
    lobulos.push({ x: t.x - rx * 0.3, y: t.y + rx * 0.3, z: th + rz * 0.62, sx: rx * 0.58, sy: rx * 0.58, sz: rz * 0.66, color: norm(mezcla(base, CLARO, 0.25)) });
  }
  return { troncos, lobulos };
}
