import type { Indices } from "@/modules/datos";
import { rectOrientado, planoEstacionamiento } from "./estacionamiento";
import { crearPrng } from "./prng";

/** Cajas del decorado y de los autos (Escena.construirDecor / construirAutos). Coordenadas del mapa. */
export interface Caja {
  x: number;
  y: number;
  /** Cota inferior (z, arriba). */
  z0: number;
  /** Tamaño en x, y (local, antes de girar) y alto en z. */
  sx: number;
  sy: number;
  sz: number;
  /** Giro alrededor de la vertical (radianes). */
  ang: number;
  color: string;
}

const PALETA_AUTOS = ["#C0392B", "#2C3E50", "#ECF0F1", "#7F8C8D", "#2980B9", "#F1C40F", "#27AE60", "#8E44AD", "#34495E", "#D35400"];

function mezcla(hexA: string, hexB: string, t: number): string {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const c = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return `#${((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1)}`;
}

export function cajasAutos(idx: Pick<Indices, "edificios">): Caja[] {
  const rnd = crearPrng(21);
  const salida: Caja[] = [];
  for (const b of idx.edificios) {
    if (b.codigo !== "ESTA" && b.codigo !== "ESTP") continue;
    for (const [x, y, ang] of planoEstacionamiento(b.codigo, b.poligono).autos) {
      const c = PALETA_AUTOS[Math.floor(rnd() * PALETA_AUTOS.length)]!;
      salida.push({ x, y, z0: 0.8, sx: 15, sy: 7, sz: 4.2, ang, color: c });
      salida.push({ x: x - 0.6 * Math.cos(ang), y: y - 0.6 * Math.sin(ang), z0: 5, sx: 8, sy: 6, sz: 3.2, ang, color: mezcla(c, "#FFFFFF", 0.55) });
    }
  }
  return salida;
}

export function cajasDecoracion(idx: Pick<Indices, "edificioPorCodigo" | "entrada">): Caja[] {
  const s: Caja[] = [];
  const caja = (x: number, y: number, z0: number, sx: number, sy: number, sz: number, ang: number, color: string) =>
    s.push({ x, y, z0, sx, sy, sz, ang, color });

  if (idx.entrada) {
    const ex = idx.entrada.x;
    const ey = idx.entrada.y - 14;
    const pilar = "#E9E3D3";
    caja(ex - 30, ey, 0, 6, 6, 54, 0, pilar);
    caja(ex + 30, ey, 0, 6, 6, 54, 0, pilar);
    caja(ex, ey, 50, 72, 6, 5, 0, "#1A9791");
    caja(ex + 50, ey - 12, 0, 11, 11, 13, 0, "#F3E7C9"); // caseta
    caja(ex + 50, ey - 12, 13, 14, 14, 2, 0, "#B8553F");
  }

  const cb = idx.edificioPorCodigo.get("CBAS");
  if (cb) {
    const r = rectOrientado(cb.poligono);
    const ux = Math.cos(r.ang);
    const uy = Math.sin(r.ang);
    for (const sgn of [-1, 1]) {
      const d = sgn * (r.largo / 2 - 8 - 3);
      const bx = r.cx + ux * d;
      const by = r.cy + uy * d;
      caja(bx, by, 0, 1.6, 1.6, 19, r.ang, "#8A9099"); // poste
      caja(bx - sgn * ux, by - sgn * uy, 12, 0.8, 11, 7, r.ang, "#F5F5F0"); // tablero
      for (let k = 0; k < 10; k++) { // aro
        const a = (2 * Math.PI * k) / 10;
        const ox = -sgn * (3.4 + 3.2 * Math.cos(a));
        const oy = 3.2 * Math.sin(a);
        caja(bx + ux * ox - uy * oy, by + uy * ox + ux * oy, 14.2, 2.2, 0.8, 0.8, r.ang + a + Math.PI / 2, "#E4572E");
      }
    }
  }

  const cd = idx.edificioPorCodigo.get("CDEP");
  if (cd) {
    const r = rectOrientado(cd.poligono);
    const ux = Math.cos(r.ang);
    const uy = Math.sin(r.ang);
    const vx = -uy;
    const vy = ux;
    for (const sgn of [-1, 1]) {
      const d = sgn * (r.largo / 2 - 10 + 1);
      const bx = r.cx + ux * d;
      const by = r.cy + uy * d;
      caja(bx + vx * 8, by + vy * 8, 0, 0.9, 0.9, 6, 0, "#F5F5F0"); // portería
      caja(bx - vx * 8, by - vy * 8, 0, 0.9, 0.9, 6, 0, "#F5F5F0");
      caja(bx, by, 5.2, 0.9, 17, 0.9, r.ang, "#F5F5F0");
    }
  }
  return s;
}
