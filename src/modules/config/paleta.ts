/**
 * Identidad visual de la guía. La marca sale del logo del TecNM Motul (dorado #9C7814); el resto son
 * neutros cálidos de la misma tonalidad y tres colores de apoyo (verde, rojo, azul) para estados.
 * Fuente única de color: debe coincidir con el bloque @theme de src/app/globals.css (hay una prueba).
 */
export const PALETA = {
  /** Carbón cálido: barras, paneles y fondos oscuros. */
  tinta: "#221E14",
  tinta2: "#322C1D",
  tinta3: "#4A4129",
  /** Dorado del logo: bordes, líneas y gráficos de marca. */
  oro: "#9C7814",
  /** Dorado de acción: botones primarios y estados activos (texto oscuro encima). */
  oroVivo: "#D6AE3A",
  /** Dorado claro: títulos y resaltes sobre fondo oscuro. */
  oroClaro: "#F0D78A",
  /** Dorado profundo: texto de marca sobre fondo claro. */
  oroProfundo: "#6E5410",
  papel: "#FAF6EA",
  arena: "#EDE4CC",
  gris: "#756D58",
  grisClaro: "#D8D0BC",
  verde: "#2F7D4E",
  rojo: "#C0462F",
  azul: "#3566AA",
} as const;

export type NombreColor = keyof typeof PALETA;

/** Color de una zona/espacio por tipo (vista interior). Desconocido → gris azulado. */
const COLOR_TIPO: Readonly<Record<string, string>> = {
  Aula: "#6FA3DE",
  Laboratorio: "#6CC596",
  Cómputo: "#3FC3D1",
  Oficina: "#E9BE5C",
  Sala: "#EE9F62",
  Sanitarios: "#A9B4C0",
  Servicio: "#C9A98A",
  Auditorio: "#A98BDB",
  Taller: "#DF8479",
  Biblioteca: "#77BDB3",
  Cubículos: "#E8D68A",
};

export const COLOR_TIPO_DESCONOCIDO = "#BFC7CF";

export function colorTipo(tipo: string): string {
  return COLOR_TIPO[tipo] ?? COLOR_TIPO_DESCONOCIDO;
}

export const TIPOS_ESPACIO_CONOCIDOS: readonly string[] = Object.keys(COLOR_TIPO);
