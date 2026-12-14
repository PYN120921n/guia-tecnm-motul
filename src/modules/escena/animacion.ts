/** Aproxima `actual` a `objetivo` con una constante de tiempo (independiente de los cuadros por segundo). */
export function amortiguar(actual: number, objetivo: number, lambda: number, dt: number): number {
  return actual + (objetivo - actual) * (1 - Math.exp(-lambda * dt));
}
