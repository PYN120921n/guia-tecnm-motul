import { EXPLOSION_PISOS, PISO_ALTO } from "@/modules/config";

/** Curva suave 0→1 (Escena.suave). */
export const suave = (t: number): number => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Altura de los muros: baja al 17 % cuando el interior se abre. */
export const alturaMuros = (alto: number, apertura: number): number => alto * lerp(1, 0.17, suave(apertura * 2));

/** Opacidad del techo: se desvanece durante la primera mitad de la apertura. */
export const opacidadTecho = (apertura: number): number => 1 - suave(apertura * 2);

/** Altura del techo: acompaña a los muros y sube 14 u al abrirse. */
export const alturaTecho = (alto: number, apertura: number): number => {
  const e1 = suave(apertura * 2);
  return alto * lerp(1, 0.17, e1) + e1 * 14;
};

/** Cota z de la losa de la planta `piso` (1 = baja). Con una sola planta visible, siempre 0. */
export function zPlanta(piso: number, apertura: number, pisoVista: number): number {
  if (pisoVista !== 0) return 0;
  return (piso - 1) * (PISO_ALTO + EXPLOSION_PISOS * suave(apertura * 2 - 1));
}

/** Altura de los tabiques del perímetro y de cada espacio según la apertura. */
export const alturaMuroPlanta = (apertura: number): number => 11 * Math.min(1, Math.max(0, apertura * 1.6));
export const alturaTabique = (apertura: number): number => 8.5 * Math.min(1, Math.max(0, apertura * 1.6));
