import { METROS_POR_MINUTO, RUTA_DP_TOLERANCIA } from "@/modules/config";
import { douglasPeucker, type Pt } from "@/modules/datos";

/**
 * Indicaciones en texto (Ruta.pde): Douglas-Peucker con tolerancia 15 u, giros, metros y minutos.
 * El componente decide la redacción (i18n); aquí solo hay datos.
 */
export type TipoPaso = "inicio" | "izquierda" | "derecha" | "llegada";

export interface Paso {
  tipo: TipoPaso;
  /** Metros del tramo que empieza en este paso (0 en la llegada). */
  metros: number;
}

const GIRO_MINIMO_GRADOS = 28;

export function construirIndicaciones(camino: readonly Pt[], metrosPorUnidad: number): Paso[] {
  if (camino.length < 2) return [{ tipo: "llegada", metros: 0 }];
  const clave = douglasPeucker(camino, RUTA_DP_TOLERANCIA);
  const pasos: Paso[] = [];
  const largo = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]) * metrosPorUnidad;
  pasos.push({ tipo: "inicio", metros: largo(clave[0]!, clave[1]!) });
  for (let i = 1; i < clave.length - 1; i++) {
    const a = clave[i - 1]!;
    const b = clave[i]!;
    const c = clave[i + 1]!;
    const v1: Pt = [b[0] - a[0], b[1] - a[1]];
    const v2: Pt = [c[0] - b[0], c[1] - b[1]];
    const cruz = v1[0] * v2[1] - v1[1] * v2[0];
    const punto = v1[0] * v2[0] + v1[1] * v2[1];
    const grados = (Math.atan2(cruz, punto) * 180) / Math.PI;
    const tramo = largo(b, c);
    if (Math.abs(grados) < GIRO_MINIMO_GRADOS) {
      pasos[pasos.length - 1]!.metros += tramo;
    } else {
      // Con y hacia el sur, un cruce positivo gira en sentido horario visto desde arriba: a la derecha.
      pasos.push({ tipo: grados > 0 ? "derecha" : "izquierda", metros: tramo });
    }
  }
  pasos.push({ tipo: "llegada", metros: 0 });
  return pasos;
}

export const minutosDeCamino = (metros: number): number => Math.max(1, Math.round(metros / METROS_POR_MINUTO));
