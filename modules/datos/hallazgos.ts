export type Severidad = "error" | "aviso" | "info";

/** Resultado de una comprobación de calidad de datos (importación o validación). */
export interface Hallazgo {
  severidad: Severidad;
  /** Código estable, p. ej. "ref_inexistente", "grafo_desconectado". */
  codigo: string;
  mensaje: string;
  tabla?: string;
  ref?: string;
}

export function hayErrores(hallazgos: readonly Hallazgo[]): boolean {
  return hallazgos.some((h) => h.severidad === "error");
}
