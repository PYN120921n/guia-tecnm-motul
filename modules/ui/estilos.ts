/** Clases de Tailwind compartidas por los botones de la guía y del administrador (mismo lenguaje visual). */
const base =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 min-h-11 text-[15px] font-bold leading-tight transition-colors select-none disabled:pointer-events-none disabled:opacity-45";

export const btn = {
  /** Botón sobre fondo oscuro. */
  oscuro: `${base} bg-tinta-2 text-papel hover:bg-tinta-3 active:bg-tinta-3`,
  /** Acción principal (dorado de marca). */
  primario: `${base} bg-oro-vivo text-tinta hover:bg-oro-claro active:bg-oro-claro`,
  /** Acción secundaria con contorno dorado. */
  contorno: `${base} border-2 border-oro-vivo text-oro-claro hover:bg-oro-vivo/15 active:bg-oro-vivo/25`,
  peligro: `${base} bg-rojo text-white hover:brightness-110 active:brightness-95`,
  /** Botón sobre fondo claro (administrador). */
  claro: `${base} border border-gris-claro bg-white text-tinta hover:bg-arena active:bg-arena`,
  claroPrimario: `${base} bg-oro-profundo text-white hover:bg-tinta-2 active:bg-tinta-2`,
  compacto: "inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-md px-2.5 text-sm font-bold transition-colors select-none disabled:pointer-events-none disabled:opacity-45",
} as const;

/** Estado «activo» de un botón oscuro (modo seleccionado, capa encendida). */
export const activo = "bg-oro-vivo text-tinta hover:bg-oro-claro";
