/** Registro de etiquetas flotantes: el overlay (DOM) las registra y el proyector (dentro del Canvas) las posiciona. */
export interface EntradaEtiqueta {
  el: HTMLElement;
  /** Posición en el mapa (x este, y sur) y altura z. */
  x: number;
  y: number;
  z: number;
  /** Última transformación aplicada (evita escribir estilos si no cambió). */
  ultimo?: string;
}

export const registroEtiquetas = new Map<string, EntradaEtiqueta>();
