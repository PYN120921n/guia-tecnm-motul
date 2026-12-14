import type { P2 } from "./curva";

export interface GeometriaCinta {
  /** Vértices (x, y, z) en el sistema de Three: x y z = (x del mapa, altura, y del mapa). */
  posiciones: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
}

/**
 * Cinta plana que sigue la polilínea (ancho `ancho`, a la altura `y`). La coordenada u avanza con la
 * distancia recorrida (una repetición de textura cada `periodo` unidades) y v cruza la cinta.
 */
export function geometriaCinta(pts: readonly P2[], ancho: number, y: number, periodo: number): GeometriaCinta {
  const n = pts.length;
  const posiciones = new Float32Array(Math.max(0, n) * 6);
  const uvs = new Float32Array(Math.max(0, n) * 4);
  const indices = new Uint32Array(Math.max(0, n - 1) * 6);
  let acum = 0;
  const h = ancho / 2;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(n - 1, i + 1)]!;
    let tx = b[0] - a[0];
    let ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l;
    ty /= l;
    const nx = -ty;
    const ny = tx;
    const p = pts[i]!;
    if (i > 0) acum += Math.hypot(p[0] - pts[i - 1]![0], p[1] - pts[i - 1]![1]);
    posiciones.set([p[0] + nx * h, y, p[1] + ny * h, p[0] - nx * h, y, p[1] - ny * h], i * 6);
    uvs.set([acum / periodo, 0, acum / periodo, 1], i * 4);
  }
  for (let i = 0; i < n - 1; i++) {
    const a = 2 * i;
    indices.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], i * 6);
  }
  return { posiciones, uvs, indices };
}
