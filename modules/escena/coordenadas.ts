/**
 * Sistema del mapa (ADR 0003): x = este, y = sur, z = arriba, 1 unidad ≈ 0.25 m.
 * Three.js usa y arriba (derecho): este → x, arriba → y, sur → z.
 */
export const aThree = (x: number, y: number, z = 0): [number, number, number] => [x, z, y];
export const deThree = (x: number, y: number, z: number): [number, number, number] => [x, z, y];
