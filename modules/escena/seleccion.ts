import { EXPLOSION_PISOS, PISO_ALTO } from "@/modules/config";
import type { Entidad, Indices } from "@/modules/datos";

/**
 * Lógica de selección (ITSM_Guia3D.pde: seleccionar*, abrirInterior, alternarInterior).
 * Funciones puras: reciben el estado y devuelven el nuevo estado más un comando de cámara.
 */

export type TipoSeleccion = "nada" | "edificio" | "espacio" | "persona" | "carrera" | "extra";

export interface EstadoSeleccion {
  tipo: TipoSeleccion;
  edificio: string | null;
  espacio: string | null;
  persona: string | null;
  carrera: string | null;
  extra: string | null;
  /** Edificios resaltados con marcador (el seleccionado y los de una carrera). */
  resaltados: string[];
  /** Edificio con el interior abierto. */
  abierto: string | null;
  /** 0 = todas las plantas; n = solo la planta n. */
  pisoVista: number;
}

export const SELECCION_VACIA: EstadoSeleccion = {
  tipo: "nada",
  edificio: null,
  espacio: null,
  persona: null,
  carrera: null,
  extra: null,
  resaltados: [],
  abierto: null,
  pisoVista: 0,
};

export type ComandoCamara =
  | { tipo: "volarPanel"; x: number; y: number; z: number; dist: number; yaw: number | null; pitch: number }
  | { tipo: "enfocarCaja"; x0: number; y0: number; x1: number; y1: number; zAlto: number };

export interface Transicion {
  estado: EstadoSeleccion;
  camara: ComandoCamara | null;
  /** Una selección manual interrumpe el recorrido automático. */
  detenerTour: boolean;
}

const rad = (g: number) => (g * Math.PI) / 180;
const sinCamara = (estado: EstadoSeleccion, detenerTour = true): Transicion => ({ estado, camara: null, detenerTour });

export function limpiar(): Transicion {
  return { estado: SELECCION_VACIA, camara: null, detenerTour: true };
}

/** Abre el interior de un edificio (si lo tiene); al cambiar de edificio vuelve a «todas las plantas». */
function conInterior(e: EstadoSeleccion, idx: Indices, codigo: string): EstadoSeleccion {
  const ed = idx.edificioPorCodigo.get(codigo);
  if (!ed || !ed.tieneInterior) return e;
  return { ...e, abierto: codigo, pisoVista: e.abierto === codigo ? e.pisoVista : 0 };
}

function sinInterior(e: EstadoSeleccion): EstadoSeleccion {
  return { ...e, abierto: null, pisoVista: 0 };
}

function cajaDeEdificio(idx: Indices, codigo: string): ComandoCamara | null {
  const b = idx.edificioPorCodigo.get(codigo);
  return b ? { tipo: "enfocarCaja", x0: b.minX, y0: b.minY, x1: b.maxX, y1: b.maxY, zAlto: b.alto } : null;
}

/** Vuelo hacia un espacio (Escena/ITSM: volarAEspacio). */
function volarAEspacio(e: EstadoSeleccion, idx: Indices, codigo: string): ComandoCamara | null {
  const esp = idx.espacioPorCodigo.get(codigo);
  if (!esp) return null;
  const b = esp.edificio;
  const z = b.pisos > 1 && e.pisoVista === 0 ? (esp.piso - 1) * (PISO_ALTO + EXPLOSION_PISOS) + 8 : 8;
  const d = Math.max(b.maxX - b.minX, b.maxY - b.minY) * 1.05 + 150;
  return { tipo: "volarPanel", x: esp.cxm, y: esp.cym, z, dist: d, yaw: null, pitch: rad(54) };
}

export function seleccionarEdificio(e: EstadoSeleccion, idx: Indices, codigo: string, volar: boolean): Transicion {
  if (!idx.edificioPorCodigo.has(codigo)) return sinCamara(e);
  const base: EstadoSeleccion = {
    ...e,
    tipo: "edificio",
    edificio: codigo,
    espacio: null,
    persona: null,
    carrera: null,
    extra: null,
    resaltados: [codigo],
  };
  const estado = e.abierto === codigo ? base : sinInterior(base);
  return { estado, camara: volar ? cajaDeEdificio(idx, codigo) : null, detenerTour: true };
}

export function seleccionarEspacio(e: EstadoSeleccion, idx: Indices, codigo: string, volar: boolean): Transicion {
  const esp = idx.espacioPorCodigo.get(codigo);
  if (!esp) return sinCamara(e);
  const ed = esp.edificio.codigo;
  const estado = conInterior(
    { ...e, tipo: "espacio", edificio: ed, espacio: codigo, persona: null, carrera: null, extra: null, resaltados: [ed] },
    idx,
    ed,
  );
  return { estado, camara: volar ? volarAEspacio(estado, idx, codigo) : null, detenerTour: true };
}

export function seleccionarPersona(e: EstadoSeleccion, idx: Indices, codigo: string): Transicion {
  const p = idx.personalPorCodigo.get(codigo);
  if (!p) return sinCamara(e);
  if (p.espacio) {
    const ed = p.espacio.edificio.codigo;
    const estado = conInterior(
      { ...e, tipo: "persona", persona: codigo, edificio: ed, espacio: p.espacio.codigo, carrera: null, extra: null, resaltados: [ed] },
      idx,
      ed,
    );
    return { estado, camara: volarAEspacio(estado, idx, p.espacio.codigo), detenerTour: true };
  }
  if (p.edificio) {
    const estado = sinInterior({
      ...e, tipo: "persona", persona: codigo, edificio: p.edificio.codigo, espacio: null, carrera: null, extra: null, resaltados: [p.edificio.codigo],
    });
    return { estado, camara: cajaDeEdificio(idx, p.edificio.codigo), detenerTour: true };
  }
  return sinCamara({ ...e, tipo: "persona", persona: codigo, edificio: null, espacio: null, carrera: null, extra: null, resaltados: [] });
}

export function seleccionarCarrera(e: EstadoSeleccion, idx: Indices, codigo: string): Transicion {
  const k = idx.carreraPorCodigo.get(codigo);
  if (!k) return sinCamara(e);
  const edificios = [...new Set(k.lugares.map((l) => (l.tipo === "espacio" ? l.espacio.edificio : l.edificio)))];
  const estado = sinInterior({
    ...e, tipo: "carrera", carrera: codigo, persona: null, extra: null, espacio: null,
    edificio: edificios[0]?.codigo ?? null, resaltados: edificios.map((b) => b.codigo),
  });
  if (edificios.length === 0) return sinCamara(estado);
  const x0 = Math.min(...edificios.map((b) => b.minX));
  const y0 = Math.min(...edificios.map((b) => b.minY));
  const x1 = Math.max(...edificios.map((b) => b.maxX));
  const y1 = Math.max(...edificios.map((b) => b.maxY));
  const zAlto = Math.max(...edificios.map((b) => b.alto));
  return { estado, camara: { tipo: "enfocarCaja", x0, y0, x1, y1, zAlto }, detenerTour: true };
}

export function seleccionarExtra(e: EstadoSeleccion, idx: Indices, codigo: string): Transicion {
  const x = idx.extraPorCodigo.get(codigo);
  if (!x) return sinCamara(e);
  if (x.espacio) {
    const ed = x.espacio.edificio.codigo;
    const estado = conInterior(
      { ...e, tipo: "extra", extra: codigo, edificio: ed, espacio: x.espacio.codigo, persona: null, carrera: null, resaltados: [ed] },
      idx,
      ed,
    );
    return { estado, camara: volarAEspacio(estado, idx, x.espacio.codigo), detenerTour: true };
  }
  if (x.edificio) {
    const estado = sinInterior({
      ...e, tipo: "extra", extra: codigo, edificio: x.edificio.codigo, espacio: null, persona: null, carrera: null, resaltados: [x.edificio.codigo],
    });
    return { estado, camara: cajaDeEdificio(idx, x.edificio.codigo), detenerTour: true };
  }
  return sinCamara({ ...e, tipo: "extra", extra: codigo, edificio: null, espacio: null, persona: null, carrera: null, resaltados: [] });
}

/** Selecciona el resultado de una búsqueda. */
export function seleccionarEntidad(e: EstadoSeleccion, idx: Indices, entidad: Pick<Entidad, "cat" | "codigo">): Transicion {
  switch (entidad.cat) {
    case "edificio": return seleccionarEdificio(e, idx, entidad.codigo, true);
    case "espacio": return seleccionarEspacio(e, idx, entidad.codigo, true);
    case "profesor":
    case "administrativo": return seleccionarPersona(e, idx, entidad.codigo);
    case "carrera": return seleccionarCarrera(e, idx, entidad.codigo);
    case "extraescolar": return seleccionarExtra(e, idx, entidad.codigo);
  }
}

export function cerrarInterior(e: EstadoSeleccion, idx: Indices): EstadoSeleccion {
  const base = sinInterior(e);
  if (e.tipo === "espacio" && e.espacio) {
    const esp = idx.espacioPorCodigo.get(e.espacio);
    return { ...base, tipo: "edificio", edificio: esp?.edificio.codigo ?? e.edificio, espacio: null };
  }
  return base;
}

/** Abre o cierra el interior de un edificio (botón «Ver interior» y doble clic). */
export function alternarInterior(e: EstadoSeleccion, idx: Indices, codigo: string): Transicion {
  const b = idx.edificioPorCodigo.get(codigo);
  if (!b || !b.tieneInterior) return sinCamara(e, false);
  if (e.abierto === codigo) return { estado: cerrarInterior(e, idx), camara: null, detenerTour: false };
  const w = b.maxX - b.minX;
  const h = b.maxY - b.minY;
  return {
    estado: conInterior(e, idx, codigo),
    camara: { tipo: "volarPanel", x: b.cx, y: b.cy, z: b.pisos > 1 ? 18 : 6, dist: Math.max(w, h) * 1.5 + 150, yaw: null, pitch: rad(57) },
    detenerTour: false,
  };
}

/** Clic (o doble clic) sobre un edificio en la escena. */
export function clicEdificio(e: EstadoSeleccion, idx: Indices, codigo: string, doble: boolean): Transicion {
  const b = idx.edificioPorCodigo.get(codigo);
  if (doble && b?.tieneInterior) {
    const sel = seleccionarEdificio(e, idx, codigo, false);
    const alt = alternarInterior(sel.estado, idx, codigo);
    return { estado: alt.estado, camara: alt.camara, detenerTour: true };
  }
  return seleccionarEdificio(e, idx, codigo, true);
}

/** Clic sobre un espacio del interior: seleccionar; el doble clic además vuela hacia él. */
export function clicEspacio(e: EstadoSeleccion, idx: Indices, codigo: string, doble: boolean): Transicion {
  return seleccionarEspacio(e, idx, codigo, doble);
}

/** Clic en el vacío: limpia la selección salvo durante un recorrido automático. */
export function clicVacio(e: EstadoSeleccion, hayTour: boolean): Transicion {
  if (e.tipo === "nada" || hayTour) return sinCamara(e, false);
  return limpiar();
}

export function fijarPiso(e: EstadoSeleccion, piso: number): EstadoSeleccion {
  return e.abierto ? { ...e, pisoVista: piso } : e;
}
