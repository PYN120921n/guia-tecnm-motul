import { create } from "zustand";
import type { RutaPlan } from "./planear";

export type EstadoRuta = "inactiva" | "caminando" | "pausa" | "llegada";
export type Velocidad = 1 | 2 | 3;

interface RutaStore {
  plan: RutaPlan | null;
  estado: EstadoRuta;
  velocidad: Velocidad;
  /** La cámara sigue a Poncho. */
  seguir: boolean;
  /** Cambia con cada ruta nueva o repetición: Poncho reinicia su avance. */
  version: number;

  iniciar: (plan: RutaPlan) => void;
  detener: () => void;
  alternarPausa: () => void;
  fijarVelocidad: (v: Velocidad) => void;
  alternarSeguir: () => void;
  repetir: () => void;
  llegar: () => void;
}

export const useRuta = create<RutaStore>()((set) => ({
  plan: null,
  estado: "inactiva",
  velocidad: 1,
  seguir: true,
  version: 0,

  iniciar: (plan) => set((s) => ({ plan, estado: "caminando", seguir: true, version: s.version + 1 })),
  detener: () => set({ plan: null, estado: "inactiva" }),
  alternarPausa: () => set((s) => (s.estado === "caminando" ? { estado: "pausa" } : s.estado === "pausa" ? { estado: "caminando" } : s)),
  fijarVelocidad: (velocidad) => set({ velocidad }),
  alternarSeguir: () => set((s) => ({ seguir: !s.seguir })),
  repetir: () => set((s) => (s.plan ? { estado: "caminando", version: s.version + 1, seguir: true } : s)),
  llegar: () => set({ estado: "llegada", seguir: false }),
}));

/**
 * Estado «vivo» de Poncho, actualizado en cada cuadro por la escena y leído por la cámara y el HUD.
 * Se guarda fuera de React a propósito: cambia 60 veces por segundo y no debe provocar renderizados.
 */
export const rutaVivo = { s: 0, x: 0, y: 0, ang: 0, activa: false, version: -1 };
