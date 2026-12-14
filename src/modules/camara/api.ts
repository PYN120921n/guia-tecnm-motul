import type { ComandoCamara } from "@/modules/escena/seleccion";
import type { EstadoCamara } from "./orbital";

export type VistaNombre = "general" | "aerea" | "perfil";

/** Puente entre el estado de la aplicación (Zustand) y el controlador de cámara dentro del Canvas. */
export interface ControladorCamara {
  ejecutar(comando: ComandoCamara, conPanel: boolean): void;
  vista(nombre: VistaNombre): void;
  /** cuenta > 0 aleja, < 0 acerca (igual que la rueda). */
  zoom(cuenta: number): void;
  /** Activa o desactiva el giro automático. */
  auto(activo: boolean): void;
  /** Centra la cámara en un punto del mapa sin cambiar la distancia. */
  irA(x: number, y: number): void;
  /** Gira la vista hasta que el norte quede arriba. */
  norte(): void;
  /** Estado suavizado de la cámara (solo lectura: lo usan la brújula y el minimapa). */
  estado(): Readonly<EstadoCamara>;
}

export const camaraApi: { actual: ControladorCamara | null } = { actual: null };
