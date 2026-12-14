import { create } from "zustand";
import type { MapaPublicado } from "@/modules/datos";
import type { FuenteMapa } from "@/modules/escena/mundo";

export type Doc = MapaPublicado;

export type Herramienta = "seleccionar" | "rectangulo" | "poligono" | "varita" | "arbol" | "borrar_arboles" | "camino" | "puerta" | "entrada" | "medir";

export type Seleccion = { tipo: "ninguna" } | { tipo: "edificio"; codigo: string } | { tipo: "arbol"; id: string } | { tipo: "nodo"; id: string };

export interface Croquis {
  url: string;
  ancho: number;
  alto: number;
  opacidad: number;
  visible: boolean;
}

const MAX_HISTORIA = 80;

interface EditorStore {
  doc: Doc | null;
  fuente: FuenteMapa | null;
  seleccion: Seleccion;
  herramienta: Herramienta;
  presetId: string;
  pasado: Doc[];
  futuro: Doc[];
  croquis: Croquis | null;
  rejilla: boolean;
  /** Cambios sin guardar en el servidor desde la última publicación o carga. */
  sucio: boolean;

  cargar: (doc: Doc, fuente: FuenteMapa) => void;
  /** Cambio con entrada en el historial (deshacer lo revierte de una vez). */
  aplicar: (f: (d: Doc) => Doc) => void;
  /** Guarda el estado actual en el historial (al empezar un arrastre). */
  punto: () => void;
  /** Cambio sin historial (cuadros intermedios de un arrastre). */
  ajustar: (f: (d: Doc) => Doc) => void;
  deshacer: () => void;
  rehacer: () => void;
  seleccionar: (s: Seleccion) => void;
  setHerramienta: (h: Herramienta) => void;
  setPreset: (id: string) => void;
  setCroquis: (c: Croquis | null) => void;
  parcharCroquis: (p: Partial<Croquis>) => void;
  alternarRejilla: () => void;
  marcarPublicado: () => void;
}

export const useEditor = create<EditorStore>()((set, get) => ({
  doc: null,
  fuente: null,
  seleccion: { tipo: "ninguna" },
  herramienta: "seleccionar",
  presetId: "aulas",
  pasado: [],
  futuro: [],
  croquis: null,
  rejilla: true,
  sucio: false,

  cargar: (doc, fuente) => set({ doc, fuente, pasado: [], futuro: [], seleccion: { tipo: "ninguna" }, sucio: false }),
  aplicar: (f) => {
    const { doc, pasado } = get();
    if (!doc) return;
    const nuevo = f(doc);
    if (nuevo === doc) return;
    set({ doc: nuevo, pasado: [...pasado, doc].slice(-MAX_HISTORIA), futuro: [], sucio: true });
  },
  punto: () => {
    const { doc, pasado } = get();
    if (doc) set({ pasado: [...pasado, doc].slice(-MAX_HISTORIA), futuro: [] });
  },
  ajustar: (f) => {
    const { doc } = get();
    if (!doc) return;
    const nuevo = f(doc);
    if (nuevo !== doc) set({ doc: nuevo, sucio: true });
  },
  deshacer: () => {
    const { doc, pasado, futuro } = get();
    const previo = pasado.at(-1);
    if (!doc || !previo) return;
    set({ doc: previo, pasado: pasado.slice(0, -1), futuro: [doc, ...futuro].slice(0, MAX_HISTORIA), sucio: true, seleccion: { tipo: "ninguna" } });
  },
  rehacer: () => {
    const { doc, pasado, futuro } = get();
    const siguiente = futuro[0];
    if (!doc || !siguiente) return;
    set({ doc: siguiente, pasado: [...pasado, doc].slice(-MAX_HISTORIA), futuro: futuro.slice(1), sucio: true, seleccion: { tipo: "ninguna" } });
  },
  seleccionar: (seleccion) => set({ seleccion }),
  setHerramienta: (herramienta) => set({ herramienta }),
  setPreset: (presetId) => set({ presetId }),
  setCroquis: (croquis) => set({ croquis }),
  parcharCroquis: (p) => set((s) => (s.croquis ? { croquis: { ...s.croquis, ...p } } : s)),
  alternarRejilla: () => set((s) => ({ rejilla: !s.rejilla })),
  marcarPublicado: () => set({ sucio: false }),
}));
