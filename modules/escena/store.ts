import { create } from "zustand";
import { camaraApi } from "@/modules/camara/api";
import type { Indices } from "@/modules/datos";
import {
  SELECCION_VACIA, alternarInterior, cerrarInterior, clicEdificio, clicEspacio, clicVacio, fijarPiso, limpiar,
  seleccionarCarrera, seleccionarEntidad, seleccionarEspacio, seleccionarEdificio, seleccionarExtra, seleccionarPersona,
  type EstadoSeleccion, type Transicion,
} from "./seleccion";
import { avanzarTour, crearTour, iniciarTour, type EstadoTour } from "./tour";
import type { Entidad } from "@/modules/datos";

export interface HoverInfo {
  tipo: "edificio" | "espacio";
  codigo: string;
  texto: string;
}

export interface AvisoTour {
  carrera: string;
  actual: number;
  total: number;
  nombre: string;
}

interface EscenaStore {
  idx: Indices | null;
  seleccion: EstadoSeleccion;
  hover: HoverInfo | null;
  tour: EstadoTour | null;
  /** Parada actual del recorrido (para el aviso en pantalla). */
  avisoTour: AvisoTour | null;

  cargar: (idx: Indices) => void;
  setHover: (h: HoverInfo | null) => void;
  clicEdificio: (codigo: string, doble: boolean) => void;
  clicEspacio: (codigo: string, doble: boolean) => void;
  clicVacio: () => void;
  seleccionarEntidad: (e: Pick<Entidad, "cat" | "codigo">) => void;
  seleccionarEdificio: (codigo: string) => void;
  seleccionarEspacio: (codigo: string) => void;
  seleccionarPersona: (codigo: string) => void;
  seleccionarCarrera: (codigo: string) => void;
  seleccionarExtra: (codigo: string) => void;
  alternarInterior: (codigo: string) => void;
  cerrarInterior: () => void;
  fijarPiso: (piso: number) => void;
  limpiar: () => void;
  iniciarRecorrido: (carrera: string) => void;
  detenerRecorrido: () => void;
  tickRecorrido: (dt: number) => void;
}

export const useEscena = create<EscenaStore>()((set, get) => {
  /** Aplica una transición: estado, comando de cámara y (opcionalmente) detiene el recorrido. */
  const aplicar = (t: Transicion, conservarTour = false) => {
    set((s) => ({
      seleccion: t.estado,
      tour: t.detenerTour && !conservarTour ? null : s.tour,
      avisoTour: t.detenerTour && !conservarTour ? null : s.avisoTour,
    }));
    if (t.camara) camaraApi.actual?.ejecutar(t.camara, t.estado.tipo !== "nada");
  };
  const conIdx = (f: (idx: Indices, e: EstadoSeleccion) => Transicion) => () => {
    const { idx, seleccion } = get();
    if (idx) aplicar(f(idx, seleccion));
  };

  const irAParada = (idx: Indices, p: EstadoTour["paradas"][number], t: EstadoTour) => {
    const e = get().seleccion;
    const tr = p.tipo === "espacio" ? seleccionarEspacio(e, idx, p.codigo, true) : seleccionarEdificio(e, idx, p.codigo, true);
    aplicar(tr, true);
    const nombre = p.tipo === "espacio" ? (idx.espacioPorCodigo.get(p.codigo)?.nombre ?? p.codigo) : (idx.edificioPorCodigo.get(p.codigo)?.nombre ?? p.codigo);
    set({ avisoTour: { carrera: t.carrera, actual: t.indice + 1, total: t.paradas.length, nombre } });
  };

  return {
    idx: null,
    seleccion: SELECCION_VACIA,
    hover: null,
    tour: null,
    avisoTour: null,

    cargar: (idx) => set({ idx, seleccion: SELECCION_VACIA, hover: null, tour: null, avisoTour: null }),
    setHover: (hover) => set({ hover }),
    clicEdificio: (codigo, doble) => {
      const { idx, seleccion } = get();
      if (idx) aplicar(clicEdificio(seleccion, idx, codigo, doble));
    },
    clicEspacio: (codigo, doble) => {
      const { idx, seleccion } = get();
      if (idx) aplicar(clicEspacio(seleccion, idx, codigo, doble));
    },
    clicVacio: () => {
      const { seleccion, tour } = get();
      aplicar(clicVacio(seleccion, tour !== null));
    },
    seleccionarEntidad: (ent) => {
      const { idx, seleccion } = get();
      if (idx) aplicar(seleccionarEntidad(seleccion, idx, ent));
    },
    seleccionarEdificio: (c) => {
      const { idx, seleccion } = get();
      if (idx) aplicar(seleccionarEdificio(seleccion, idx, c, true));
    },
    seleccionarEspacio: (c) => {
      const { idx, seleccion } = get();
      if (idx) aplicar(seleccionarEspacio(seleccion, idx, c, true));
    },
    seleccionarPersona: (c) => {
      const { idx, seleccion } = get();
      if (idx) aplicar(seleccionarPersona(seleccion, idx, c));
    },
    seleccionarCarrera: (c) => {
      const { idx, seleccion } = get();
      if (idx) aplicar(seleccionarCarrera(seleccion, idx, c));
    },
    seleccionarExtra: (c) => {
      const { idx, seleccion } = get();
      if (idx) aplicar(seleccionarExtra(seleccion, idx, c));
    },
    alternarInterior: (codigo) => {
      const { idx, seleccion } = get();
      if (idx) aplicar(alternarInterior(seleccion, idx, codigo));
    },
    cerrarInterior: () => {
      const { idx, seleccion } = get();
      if (idx) set({ seleccion: cerrarInterior(seleccion, idx) });
    },
    fijarPiso: (piso) => set((s) => ({ seleccion: fijarPiso(s.seleccion, piso) })),
    limpiar: conIdx(() => limpiar()),

    iniciarRecorrido: (carrera) => {
      const { idx, seleccion } = get();
      const k = idx?.carreraPorCodigo.get(carrera);
      if (!idx || !k) return;
      const t = crearTour(k);
      if (!t) return;
      const { tour, paradaNueva } = iniciarTour(t);
      set({ tour });
      if (tour && paradaNueva) {
        aplicar(seleccionarCarrera(seleccion, idx, carrera), true);
        irAParada(idx, paradaNueva, tour);
      }
    },
    detenerRecorrido: () => set({ tour: null, avisoTour: null }),
    tickRecorrido: (dt) => {
      const { tour, idx } = get();
      if (!tour || !idx) return;
      const r = avanzarTour(tour, dt);
      set({ tour: r.tour });
      if (r.paradaNueva && r.tour) irAParada(idx, r.paradaNueva, r.tour);
      if (!r.tour) set({ avisoTour: null });
    },
  };
});
