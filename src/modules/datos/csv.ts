import Papa from "papaparse";

export type Fila = Record<string, string>;

export class ErrorCsv extends Error {
  constructor(
    public readonly archivo: string,
    mensaje: string,
    public readonly fila?: number,
  ) {
    super(`${archivo}${fila ? ` (fila ${fila})` : ""}: ${mensaje}`);
    this.name = "ErrorCsv";
  }
}

/**
 * Lee un CSV con encabezado (UTF-8, comillas, CRLF o LF, BOM opcional).
 * Los valores se recortan en los extremos. Lanza ErrorCsv si el formato es inválido
 * o faltan columnas requeridas.
 */
export function parsearCsv(texto: string, archivo: string, columnasRequeridas: readonly string[] = []): Fila[] {
  const limpio = texto.replace(/^\uFEFF/, "");
  const r = Papa.parse<Record<string, string | undefined>>(limpio, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });

  const primero = r.errors[0];
  if (primero) {
    throw new ErrorCsv(archivo, primero.message, typeof primero.row === "number" ? primero.row + 2 : undefined);
  }

  const campos = r.meta.fields ?? [];
  const faltan = columnasRequeridas.filter((c) => !campos.includes(c));
  if (faltan.length > 0) {
    throw new ErrorCsv(archivo, `faltan columnas: ${faltan.join(", ")}`);
  }

  return r.data.map((fila) => {
    const limpia: Fila = {};
    for (const [k, v] of Object.entries(fila)) limpia[k] = (v ?? "").trim();
    return limpia;
  });
}

/** "a|b|c" → ["a","b","c"] (sin vacíos). Equivale a Datos.lineas(). */
export function lineas(texto: string): string[] {
  return texto
    .split("|")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** "x y;x y;..." → [[x,y],...]. Equivale a Datos.pares(). */
export function pares(texto: string, archivo = "pares", fila?: number): [number, number][] {
  const out: [number, number][] = [];
  for (const trozo of texto.split(";")) {
    const t = trozo.trim();
    if (t === "") continue;
    const partes = t.split(/\s+/);
    const x = Number(partes[0]);
    const y = Number(partes[1]);
    if (partes.length !== 2 || !Number.isFinite(x) || !Number.isFinite(y)) {
      throw new ErrorCsv(archivo, `par de coordenadas inválido: "${t}"`, fila);
    }
    out.push([x, y]);
  }
  return out;
}
