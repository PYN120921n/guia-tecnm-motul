import { readFileSync } from "node:fs";
import { join } from "node:path";
import { importarContenidoDesdeCsv, type FuentesCsv, type ResultadoImportacion } from "../../src/modules/datos";
import { uuid5, NAMESPACE_GUIA3D } from "./uuid5";

export const DIR_ORIGINAL = join(process.cwd(), "data", "original");

/** Lee los CSV originales (data/original) como texto. */
export function leerFuentes(dir: string = DIR_ORIGINAL): FuentesCsv {
  const f = (nombre: string) => readFileSync(join(dir, nombre), "utf8");
  return {
    edificios: f("edificios.csv"),
    aulas: f("aulas.csv"),
    personal: f("personal.csv"),
    carreras: f("carreras.csv"),
    extraescolares: f("extraescolares.csv"),
    grafo_nodos: f("grafo_nodos.csv"),
    grafo_aristas: f("grafo_aristas.csv"),
    arboles: f("arboles.csv"),
    acerca: f("acerca.txt"),
  };
}

/** Importa los CSV con ids deterministas (UUIDv5 por campus): el seed es idempotente. */
export function importarOriginal(campusSlug: string, dir?: string): ResultadoImportacion {
  return importarContenidoDesdeCsv(leerFuentes(dir), {
    generarId: (clave) => uuid5(`${campusSlug}:${clave}`, NAMESPACE_GUIA3D),
  });
}
