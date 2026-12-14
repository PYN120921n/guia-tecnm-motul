import { create } from "zustand";

/** Globo de diálogo de Poncho (Dialogo.pde): una frase corta que se desvanece sola (~4.5 s). */
export const DURACION_GLOBO_MS = 4500;

interface DialogoStore {
  texto: string | null;
  /** Cambia con cada frase para reiniciar el temporizador aunque el texto se repita. */
  id: number;
  decir: (texto: string, ms?: number) => void;
  callar: () => void;
}

let temporizador: ReturnType<typeof setTimeout> | undefined;

export const useDialogo = create<DialogoStore>()((set) => ({
  texto: null,
  id: 0,
  decir: (texto, ms = DURACION_GLOBO_MS) => {
    if (temporizador) clearTimeout(temporizador);
    set((s) => ({ texto, id: s.id + 1 }));
    temporizador = setTimeout(() => set({ texto: null }), ms);
  },
  callar: () => {
    if (temporizador) clearTimeout(temporizador);
    set({ texto: null });
  },
}));
