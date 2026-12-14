import type { Entidad, EdificioIdx, EspacioIdx, Indices } from "@/modules/datos";
import { nodoMasCercano, type Grafo } from "./grafo";

/** Lugar al que se guía al visitante: siempre termina en la puerta de un edificio o zona. */
export interface DestinoRuta {
  nombre: string;
  subtitulo: string;
  edificio: EdificioIdx;
  espacio: EspacioIdx | null;
  /** Posición exacta de la puerta (unidades del mapa). */
  x: number;
  y: number;
  /** Planta del espacio (1 = baja) si el destino está dentro de un edificio de varias plantas. */
  piso: number;
}

const plantaTexto = (e: EdificioIdx, piso: number): string => (e.pisos > 1 ? (piso === 1 ? "planta baja" : "planta alta") : "");

function deEdificio(e: EdificioIdx, nombre?: string, subtitulo?: string, espacio: EspacioIdx | null = null): DestinoRuta {
  return {
    nombre: nombre ?? e.nombre,
    subtitulo: subtitulo ?? e.subtitulo,
    edificio: e,
    espacio,
    x: e.puerta_x,
    y: e.puerta_y,
    piso: espacio?.piso ?? 1,
  };
}

function deEspacio(s: EspacioIdx): DestinoRuta {
  const planta = plantaTexto(s.edificio, s.piso);
  return deEdificio(s.edificio, s.nombre, planta ? `${s.edificio.nombre} · ${planta}` : s.edificio.nombre, s);
}

/** Convierte una entidad del buscador (o la selección actual) en un destino con puerta. */
export function resolverDestino(idx: Indices, ent: Pick<Entidad, "cat" | "codigo">): DestinoRuta | null {
  switch (ent.cat) {
    case "edificio": {
      const e = idx.edificioPorCodigo.get(ent.codigo);
      return e ? deEdificio(e) : null;
    }
    case "espacio": {
      const s = idx.espacioPorCodigo.get(ent.codigo);
      return s ? deEspacio(s) : null;
    }
    case "profesor":
    case "administrativo": {
      const p = idx.personalPorCodigo.get(ent.codigo);
      if (!p) return null;
      if (p.espacio) return { ...deEspacio(p.espacio), nombre: p.nombre };
      return p.edificio ? deEdificio(p.edificio, p.nombre, p.edificio.nombre) : null;
    }
    case "carrera": {
      const k = idx.carreraPorCodigo.get(ent.codigo);
      const lugar = k?.lugares[0];
      if (!k || !lugar) return null;
      return lugar.tipo === "espacio" ? { ...deEspacio(lugar.espacio), nombre: k.nombre } : deEdificio(lugar.edificio, k.nombre, lugar.edificio.nombre);
    }
    case "extraescolar": {
      const x = idx.extraPorCodigo.get(ent.codigo);
      if (!x) return null;
      if (x.espacio) return { ...deEspacio(x.espacio), nombre: x.nombre };
      return x.edificio ? deEdificio(x.edificio, x.nombre, x.edificio.nombre) : null;
    }
  }
}

/** Nodo del grafo donde termina la ruta: el nodo «puerta» del edificio o, si no hay, el más cercano a su puerta. */
export function nodoDeDestino(g: Grafo, d: DestinoRuta): string | null {
  const nodo =
    nodoMasCercano(g, d.x, d.y, (n) => n.tipo === "puerta" && n.edificio_codigo === d.edificio.codigo) ?? nodoMasCercano(g, d.x, d.y);
  return nodo?.id ?? null;
}
