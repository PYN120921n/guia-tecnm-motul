import { create } from "zustand";
import { METROS_POR_UNIDAD } from "@/modules/config";
import {
  ESTILO_PREDETERMINADO, leerEstilo,
  type Arbol, type Arista, type EstiloMapa, type MapaPublicado, type Nodo, type PuntoSalida, type Texto,
} from "@/modules/datos";
import { construirGrafo, type Grafo } from "@/modules/ruta/grafo";

export type FuenteMapa = "demo" | "archivo" | "supabase" | "editor";

/** Todo lo que la escena necesita además de los índices: árboles, grafo, estilo del suelo, textos y ajustes. */
export interface DatosMundo {
  fuente: FuenteMapa;
  nombreCampus: string;
  nombreCorto: string;
  institucion: string;
  metrosPorUnidad: number;
  arboles: readonly Arbol[];
  nodos: readonly Nodo[];
  aristas: readonly Arista[];
  puntosSalida: readonly PuntoSalida[];
  textos: readonly Texto[];
  grafo: Grafo;
  estilo: EstiloMapa;
  ajustes: Record<string, unknown>;
  /** Hacia dónde mira la entrada principal, en grados desde el norte (0 = norte). */
  entradaGrados: number;
}

export function derivarMundo(mapa: MapaPublicado, ajustes: Record<string, unknown> = {}, fuente: FuenteMapa = "demo"): DatosMundo {
  const punto = mapa.puntos_salida.find((p) => p.tipo === "entrada" && p.activo) ?? mapa.puntos_salida.find((p) => p.codigo === "ENTRADA");
  return {
    fuente,
    nombreCampus: mapa.campus.nombre,
    nombreCorto: mapa.campus.nombre_corto,
    institucion: mapa.campus.institucion,
    metrosPorUnidad: mapa.campus.metros_por_unidad || METROS_POR_UNIDAD,
    arboles: mapa.arboles,
    nodos: mapa.grafo.nodos,
    aristas: mapa.grafo.aristas,
    puntosSalida: mapa.puntos_salida,
    textos: mapa.textos,
    grafo: construirGrafo(mapa.grafo.nodos, mapa.grafo.aristas),
    estilo: leerEstilo(mapa.textos),
    ajustes,
    entradaGrados: punto?.orientacion ?? 0,
  };
}

const VACIO: DatosMundo = {
  fuente: "demo",
  nombreCampus: "",
  nombreCorto: "",
  institucion: "",
  metrosPorUnidad: METROS_POR_UNIDAD,
  arboles: [],
  nodos: [],
  aristas: [],
  puntosSalida: [],
  textos: [],
  grafo: construirGrafo([], []),
  estilo: { ...ESTILO_PREDETERMINADO },
  ajustes: {},
  entradaGrados: 0,
};

interface MundoStore extends DatosMundo {
  cargar: (d: DatosMundo) => void;
}

/** Datos del mapa que no son índices de consulta. Lo comparten la guía y la vista previa del editor. */
export const useMundo = create<MundoStore>()((set) => ({
  ...VACIO,
  cargar: (d) => set(d),
}));

/** Texto del catálogo de textos por clave e idioma (con respaldo a español). */
export function textoDe(textos: readonly Texto[], clave: string, idioma: string): unknown {
  return (textos.find((t) => t.clave === clave && t.idioma === idioma) ?? textos.find((t) => t.clave === clave && t.idioma === "es"))?.valor;
}
