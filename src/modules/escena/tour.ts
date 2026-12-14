import type { CarreraIdx, EspacioIdx } from "@/modules/datos";

/** Recorrido automático del «Escaparate tecnológico» por los lugares de una carrera. */
export const SEGUNDOS_POR_PARADA = 4.6;

export interface EstadoTour {
  carrera: string;
  /** Códigos de espacio (o edificio si el lugar no es un espacio) en orden. */
  paradas: Array<{ tipo: "espacio" | "edificio"; codigo: string }>;
  indice: number;
  /** Segundos en la parada actual. */
  t: number;
}

export function crearTour(c: Pick<CarreraIdx, "codigo" | "lugares" | "escaparate">): EstadoTour | null {
  const paradas = c.lugares.map((l) =>
    l.tipo === "espacio" ? { tipo: "espacio" as const, codigo: l.espacio.codigo } : { tipo: "edificio" as const, codigo: l.edificio.codigo },
  );
  if (paradas.length === 0) return null;
  return { carrera: c.codigo, paradas, indice: 0, t: 0 };
}

export interface ResultadoTour {
  tour: EstadoTour | null;
  /** Parada a la que hay que volar ahora (cambió o es la primera). */
  paradaNueva: EstadoTour["paradas"][number] | null;
}

/** Parada inicial: el recorrido arranca volando a la primera. */
export function iniciarTour(t: EstadoTour): ResultadoTour {
  return { tour: t, paradaNueva: t.paradas[0] ?? null };
}

/** Avanza `dt` segundos; al terminar la última parada el recorrido concluye (tour = null). */
export function avanzarTour(t: EstadoTour, dt: number): ResultadoTour {
  const nt = t.t + dt;
  if (nt < SEGUNDOS_POR_PARADA) return { tour: { ...t, t: nt }, paradaNueva: null };
  const siguiente = t.indice + 1;
  if (siguiente >= t.paradas.length) return { tour: null, paradaNueva: null };
  return { tour: { ...t, indice: siguiente, t: 0 }, paradaNueva: t.paradas[siguiente]! };
}

/** Texto de apoyo de un laboratorio en el recorrido. */
export function etiquetaParada(e: Pick<EspacioIdx, "nombre">): string {
  return e.nombre;
}
