import { ALTO_ZONA_MAX } from "@/modules/config";
import { normalizar, type Edificio, type Indices } from "@/modules/datos";
import type { Caja } from "./cajas";
import { planoEstacionamiento, rectOrientado } from "./estacionamiento";
import { crearPrng } from "./prng";

/**
 * Zonas planas (alto = 0): canchas, estacionamientos, plazas y jardines. El tipo se deduce de «tipo» y «nombre»
 * del edificio, así el administrador puede crear zonas nuevas sin tocar el código.
 */
export type TipoZona = "basquet" | "futbol" | "estacionamiento" | "plaza" | "jardin" | "generica";

export const esZona = (e: Pick<Edificio, "alto" | "es_zona">): boolean => e.es_zona || e.alto <= ALTO_ZONA_MAX;

export function tipoZona(e: Pick<Edificio, "codigo" | "nombre" | "tipo">): TipoZona {
  const tipo = normalizar(e.tipo);
  const nombre = normalizar(e.nombre);
  if (tipo.includes("estacionamiento") || nombre.includes("estacionamiento") || e.codigo === "ESTA" || e.codigo === "ESTP") return "estacionamiento";
  if (tipo.includes("deporte") || tipo.includes("cancha") || nombre.includes("cancha") || e.codigo === "CBAS" || e.codigo === "CDEP") {
    const baloncesto = [tipo, nombre].some((t) => t.includes("basquet") || t.includes("baloncesto"));
    return baloncesto || e.codigo === "CBAS" ? "basquet" : "futbol";
  }
  if (tipo.includes("plaza") || nombre.includes("plaza")) return "plaza";
  if (tipo.includes("jardin") || tipo.includes("verde") || nombre.includes("jardin") || nombre.includes("area verde")) return "jardin";
  return "generica";
}

const PALETA_AUTOS = ["#C0392B", "#2C3E50", "#ECF0F1", "#7F8C8D", "#2980B9", "#F1C40F", "#27AE60", "#8E44AD", "#34495E", "#D35400"];

function mezcla(hexA: string, hexB: string, t: number): string {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const c = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return `#${((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1)}`;
}

/** Autos de todos los estacionamientos del mapa (mismo reparto y colores que el original para ESTA y ESTP). */
export function cajasAutosZonas(edificios: ReadonlyArray<Pick<Edificio, "codigo" | "nombre" | "tipo" | "poligono">>): Caja[] {
  const rnd = crearPrng(21);
  const salida: Caja[] = [];
  for (const b of edificios) {
    if (tipoZona(b) !== "estacionamiento") continue;
    for (const [x, y, ang] of planoEstacionamiento(b.codigo, b.poligono).autos) {
      const c = PALETA_AUTOS[Math.floor(rnd() * PALETA_AUTOS.length)]!;
      salida.push({ x, y, z0: 0.8, sx: 15, sy: 7, sz: 4.2, ang, color: c });
      salida.push({ x: x - 0.6 * Math.cos(ang), y: y - 0.6 * Math.sin(ang), z0: 5, sx: 8, sy: 6, sz: 3.2, ang, color: mezcla(c, "#FFFFFF", 0.55) });
    }
  }
  return salida;
}

/** Aros de las canchas de básquetbol y porterías de las canchas deportivas. El arco de la entrada es un componente aparte. */
export function cajasDecoracionZonas(idx: Pick<Indices, "edificios">): Caja[] {
  const s: Caja[] = [];
  const caja = (x: number, y: number, z0: number, sx: number, sy: number, sz: number, ang: number, color: string) =>
    s.push({ x, y, z0, sx, sy, sz, ang, color });

  for (const b of idx.edificios) {
    const tipo = tipoZona(b);
    if (!esZona(b) || b.poligono.length < 3) continue;
    const r = rectOrientado(b.poligono);
    const ux = Math.cos(r.ang);
    const uy = Math.sin(r.ang);
    if (tipo === "basquet") {
      for (const sgn of [-1, 1]) {
        const d = sgn * (r.largo / 2 - 8 - 3);
        const bx = r.cx + ux * d;
        const by = r.cy + uy * d;
        caja(bx, by, 0, 1.6, 1.6, 19, r.ang, "#8A9099");
        caja(bx - sgn * ux, by - sgn * uy, 12, 0.8, 11, 7, r.ang, "#F5F5F0");
        for (let k = 0; k < 10; k++) {
          const a = (2 * Math.PI * k) / 10;
          const ox = -sgn * (3.4 + 3.2 * Math.cos(a));
          const oy = 3.2 * Math.sin(a);
          caja(bx + ux * ox - uy * oy, by + uy * ox + ux * oy, 14.2, 2.2, 0.8, 0.8, r.ang + a + Math.PI / 2, "#E4572E");
        }
      }
    } else if (tipo === "futbol") {
      const vx = -uy;
      const vy = ux;
      for (const sgn of [-1, 1]) {
        const d = sgn * (r.largo / 2 - 10 + 1);
        const bx = r.cx + ux * d;
        const by = r.cy + uy * d;
        caja(bx + vx * 8, by + vy * 8, 0, 0.9, 0.9, 6, 0, "#F5F5F0");
        caja(bx - vx * 8, by - vy * 8, 0, 0.9, 0.9, 6, 0, "#F5F5F0");
        caja(bx, by, 5.2, 0.9, 17, 0.9, r.ang, "#F5F5F0");
      }
    }
  }
  return s;
}
