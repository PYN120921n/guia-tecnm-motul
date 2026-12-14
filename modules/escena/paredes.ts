import { ShapeUtils, Vector2 } from "three";
import type { Poligono } from "@/modules/datos";

/** Geometría de edificios en coordenadas de Three (x, y arriba, z = y del mapa), lista para BufferGeometry. */
export interface GeometriaPlana {
  posiciones: Float32Array;
  normales: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
}

class Constructor {
  pos: number[] = [];
  nor: number[] = [];
  uv: number[] = [];
  idx: number[] = [];

  vertice(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number): number {
    this.pos.push(x, y, z);
    this.nor.push(nx, ny, nz);
    this.uv.push(u, v);
    return this.pos.length / 3 - 1;
  }

  /** Triángulo con el sentido de giro corregido para que su cara frontal mire hacia (nx, ny, nz). */
  triangulo(a: number, b: number, c: number, nx: number, ny: number, nz: number): void {
    const p = (i: number) => [this.pos[3 * i]!, this.pos[3 * i + 1]!, this.pos[3 * i + 2]!] as const;
    const [ax, ay, az] = p(a);
    const [bx, by, bz] = p(b);
    const [cx, cy, cz] = p(c);
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
    if (gx * nx + gy * ny + gz * nz >= 0) this.idx.push(a, b, c);
    else this.idx.push(a, c, b);
  }

  resultado(): GeometriaPlana {
    return {
      posiciones: new Float32Array(this.pos),
      normales: new Float32Array(this.nor),
      uvs: new Float32Array(this.uv),
      indices: new Uint32Array(this.idx),
    };
  }
}

/** Normal exterior de la arista (dx, dy) según la orientación del polígono (en el plano del mapa). */
export function normalExterior(dx: number, dy: number, orient: 1 | -1): [number, number] {
  const l = Math.hypot(dx, dy);
  return orient > 0 ? [dy / l, -dx / l] : [-dy / l, dx / l];
}

/**
 * Muros extruidos de 0 a `alto`. Textura de fachada: una repetición cada 32 u en horizontal y
 * cada `pisoAlto` en vertical (v = 1 arriba; la textura se repite).
 */
export function construirParedes(poligono: Poligono, alto: number, orient: 1 | -1, pisoAlto: number): GeometriaPlana {
  const g = new Constructor();
  const n = poligono.length;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = poligono[i]!;
    const [x1, y1] = poligono[(i + 1) % n]!;
    const dx = x1 - x0, dy = y1 - y0;
    const l = Math.hypot(dx, dy);
    if (l < 0.01) continue;
    const [nx, nz] = normalExterior(dx, dy, orient);
    const u1 = l / 32;
    const vAbajo = 1 - alto / pisoAlto;
    const a = g.vertice(x0, 0, y0, nx, 0, nz, 0, vAbajo);
    const b = g.vertice(x1, 0, y1, nx, 0, nz, u1, vAbajo);
    const c = g.vertice(x1, alto, y1, nx, 0, nz, u1, 1);
    const d = g.vertice(x0, alto, y0, nx, 0, nz, 0, 1);
    g.triangulo(a, b, c, nx, 0, nz);
    g.triangulo(a, c, d, nx, 0, nz);
  }
  return g.resultado();
}

/** Tapa horizontal (techo o zona plana) a la altura `y`, normal hacia arriba. */
export function construirTapa(poligono: Poligono, y: number): GeometriaPlana {
  const g = new Constructor();
  const puntos = poligono.map(([x, z]) => new Vector2(x, z));
  const caras = ShapeUtils.triangulateShape(puntos, []);
  const ids = poligono.map(([x, z]) => g.vertice(x, y, z, 0, 1, 0, x / 100, z / 100));
  for (const [a, b, c] of caras) g.triangulo(ids[a!]!, ids[b!]!, ids[c!]!, 0, 1, 0);
  return g.resultado();
}

/** Borde claro (parapeto) de `ancho` hacia fuera del polígono, a la altura `y`. */
export function construirParapeto(poligono: Poligono, y: number, orient: 1 | -1, ancho = 1.3): GeometriaPlana {
  const g = new Constructor();
  const n = poligono.length;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = poligono[i]!;
    const [x1, y1] = poligono[(i + 1) % n]!;
    const dx = x1 - x0, dy = y1 - y0;
    if (Math.hypot(dx, dy) < 0.01) continue;
    const [nx, nz] = normalExterior(dx, dy, orient);
    const a = g.vertice(x0, y, y0, 0, 1, 0, 0, 0);
    const b = g.vertice(x1, y, y1, 0, 1, 0, 1, 0);
    const c = g.vertice(x1 + nx * ancho, y, y1 + nz * ancho, 0, 1, 0, 1, 1);
    const d = g.vertice(x0 + nx * ancho, y, y0 + nz * ancho, 0, 1, 0, 0, 1);
    g.triangulo(a, b, c, 0, 1, 0);
    g.triangulo(a, c, d, 0, 1, 0);
  }
  return g.resultado();
}

/** Línea cerrada del contorno a la altura `y` (para el realce dorado). Devuelve x,y,z consecutivos. */
export function contorno(poligono: Poligono, y: number): Float32Array {
  const out = new Float32Array(poligono.length * 3);
  poligono.forEach(([x, z], i) => {
    out[3 * i] = x;
    out[3 * i + 1] = y;
    out[3 * i + 2] = z;
  });
  return out;
}

/** Ángulo (radianes, en el plano del mapa) de la arista del polígono más cercana al punto: orienta la puerta. */
export function anguloAristaCercana(poligono: Poligono, px: number, py: number): number {
  let mejor = Infinity;
  let ang = 0;
  const n = poligono.length;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = poligono[i]!;
    const [x1, y1] = poligono[(i + 1) % n]!;
    const dx = x1 - x0, dy = y1 - y0;
    const l2 = dx * dx + dy * dy;
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / l2));
    const d = Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy));
    if (d < mejor) { mejor = d; ang = Math.atan2(dy, dx); }
  }
  return ang;
}
