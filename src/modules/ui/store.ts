import { create } from "zustand";
import { CATEGORIAS_VISIBLES, type Categoria } from "@/modules/config";

export type ModoGuia = "libre" | "dirigida";
export type ModalGuia = "acerca" | "mision" | "carreras" | "ayuda";

/** Estado de la interfaz: portada, modo, buscador, filtros, capas y ventanas. */
interface UiStore {
  /** Portada de bienvenida visible (al abrir y al pulsar «Salir»). */
  portada: boolean;
  modo: ModoGuia;
  etiquetas: boolean;
  /** Croquis plano (vista 2D) sobre la maqueta. */
  plano: boolean;
  minimapa: boolean;
  modal: ModalGuia | null;

  consulta: string;
  /** El menú de resultados está desplegado. */
  abierto: boolean;
  /** Resultado resaltado con las flechas. */
  indice: number;
  filtros: Categoria[];
  ayuda: boolean;
  incluirProfesores: boolean;

  setPortada: (v: boolean) => void;
  setModo: (m: ModoGuia) => void;
  alternarEtiquetas: () => void;
  alternarPlano: () => void;
  setPlano: (v: boolean) => void;
  alternarMinimapa: () => void;
  abrirModal: (m: ModalGuia) => void;
  cerrarModal: () => void;

  setConsulta: (q: string) => void;
  setAbierto: (a: boolean) => void;
  setIndice: (i: number) => void;
  alternarFiltro: (c: Categoria) => void;
  setAyuda: (a: boolean) => void;
  fijarIncluirProfesores: (v: boolean) => void;
}

export const useUi = create<UiStore>()((set) => ({
  portada: true,
  modo: "libre",
  etiquetas: true,
  plano: false,
  minimapa: true,
  modal: null,

  consulta: "",
  abierto: false,
  indice: 0,
  filtros: [...CATEGORIAS_VISIBLES],
  ayuda: false,
  incluirProfesores: false,

  setPortada: (portada) => set({ portada }),
  setModo: (modo) => set({ modo }),
  alternarEtiquetas: () => set((s) => ({ etiquetas: !s.etiquetas })),
  alternarPlano: () => set((s) => ({ plano: !s.plano })),
  setPlano: (plano) => set({ plano }),
  alternarMinimapa: () => set((s) => ({ minimapa: !s.minimapa })),
  abrirModal: (modal) => set({ modal }),
  cerrarModal: () => set({ modal: null }),

  setConsulta: (consulta) => set({ consulta, indice: 0, abierto: consulta.trim().length > 0 }),
  setAbierto: (abierto) => set({ abierto }),
  setIndice: (indice) => set({ indice }),
  alternarFiltro: (c) =>
    set((s) => ({ filtros: s.filtros.includes(c) ? s.filtros.filter((x) => x !== c) : [...s.filtros, c], indice: 0 })),
  setAyuda: (ayuda) => set({ ayuda }),
  fijarIncluirProfesores: (v) =>
    set((s) => {
      const filtros = v ? (s.filtros.includes("profesor") ? s.filtros : [...s.filtros, "profesor" as Categoria]) : s.filtros.filter((c) => c !== "profesor");
      return { incluirProfesores: v, filtros };
    }),
}));
