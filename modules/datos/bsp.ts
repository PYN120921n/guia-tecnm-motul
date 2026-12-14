import { BSP_MARGEN, BSP_TABIQUE } from "@/modules/config";
import type { Edificio, Espacio } from "./esquemas";
import { esRectangulo, limites } from "./geometria";

/** Reparto esquemático de aulas dentro de un piso (Datos.bsp / distribuirInterior). */

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * Divide `rect` entre los espacios (en el orden dado) de forma proporcional a su "ancho":
 * corta por donde la suma acumulada se acerca más a la mitad, a lo largo de la dimensión mayor.
 */
export function repartirBSP(
  espacios: ReadonlyArray<Pick<Espacio, "codigo" | "ancho">>,
  rect: Rect,
  tabique: number = BSP_TABIQUE,
): Map<string, Rect> {
  const salida = new Map<string, Rect>();

  const rec = (a: number, b: number, x0: number, y0: number, x1: number, y1: number): void => {
    if (b - a === 1) {
      salida.set(espacios[a]!.codigo, { x0, y0, x1, y1 });
      return;
    }
    let total = 0;
    for (let i = a; i < b; i++) total += espacios[i]!.ancho;
    let acum = 0;
    let mejor = 1e9;
    let k = a + 1;
    for (let i = a; i < b - 1; i++) {
      acum += espacios[i]!.ancho;
      const d = Math.abs(acum - total * 0.5);
      if (d < mejor) {
        mejor = d;
        k = i + 1;
      }
    }
    let sa = 0;
    for (let i = a; i < k; i++) sa += espacios[i]!.ancho;
    const f = sa / total;
    if (x1 - x0 >= y1 - y0) {
      const xm = x0 + (x1 - x0) * f;
      rec(a, k, x0, y0, xm - tabique, y1);
      rec(k, b, xm + tabique, y0, x1, y1);
    } else {
      const ym = y0 + (y1 - y0) * f;
      rec(a, k, x0, y0, x1, ym - tabique);
      rec(k, b, x0, ym + tabique, x1, y1);
    }
  };

  if (espacios.length > 0) rec(0, espacios.length, rect.x0, rect.y0, rect.x1, rect.y1);
  return salida;
}

/**
 * Distribuye los espacios de un edificio, piso por piso. Solo edificios rectangulares con
 * espacios tienen interior (igual que el original). Si un espacio trae polígono propio, ese
 * polígono manda y no se reparte (lo usa el editor de planos de la Fase 4).
 */
export function distribuirInterior(
  edificio: Pick<Edificio, "poligono" | "pisos">,
  espacios: ReadonlyArray<Espacio>,
  margen: number = BSP_MARGEN,
): Map<string, Rect> {
  const salida = new Map<string, Rect>();
  if (espacios.length === 0 || !esRectangulo(edificio.poligono)) return salida;
  const l = limites(edificio.poligono);
  for (let piso = 1; piso <= edificio.pisos; piso++) {
    const lista = espacios.filter((e) => e.piso === piso).sort((a, b) => a.orden - b.orden);
    if (lista.length === 0) continue;
    const r = repartirBSP(lista, {
      x0: l.minX + margen,
      y0: l.minY + margen,
      x1: l.maxX - margen,
      y1: l.maxY - margen,
    });
    for (const [codigo, rect] of r) salida.set(codigo, rect);
  }
  return salida;
}
