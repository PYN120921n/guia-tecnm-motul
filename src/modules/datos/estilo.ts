import type { Texto } from "./esquemas";

/**
 * Estilo del suelo de la maqueta. Se guarda como un texto versionado (clave «mapa.estilo») para que viaje
 * con el mapa publicado sin cambiar el esquema de la base de datos.
 */
export interface EstiloMapa {
  /** URL de una capa de caminos ya dibujada (WebP con transparencia, a 2× el mapa). null = sin capa. */
  caminosCapa: string | null;
  /** Dibuja los caminos a partir de las aristas del grafo (mapas creados o editados en el administrador). */
  caminosDesdeGrafo: boolean;
}

export const CLAVE_ESTILO = "mapa.estilo";
export const ESTILO_PREDETERMINADO: EstiloMapa = { caminosCapa: null, caminosDesdeGrafo: true };

const urlSegura = (v: unknown): string | null => (typeof v === "string" && /^(\/[^/\\]|https:\/\/)/.test(v) ? v : null);

export function leerEstilo(textos: readonly Texto[]): EstiloMapa {
  const valor = textos.find((t) => t.clave === CLAVE_ESTILO)?.valor;
  if (!valor || typeof valor !== "object") return { ...ESTILO_PREDETERMINADO };
  const o = valor as Record<string, unknown>;
  const capa = urlSegura(o["caminos_capa"]);
  const grafo = typeof o["caminos_desde_grafo"] === "boolean" ? o["caminos_desde_grafo"] : capa === null;
  return { caminosCapa: capa, caminosDesdeGrafo: grafo };
}

export function escribirEstilo(textos: readonly Texto[], estilo: EstiloMapa): Texto[] {
  const fila: Texto = {
    clave: CLAVE_ESTILO,
    idioma: "es",
    valor: { caminos_capa: estilo.caminosCapa, caminos_desde_grafo: estilo.caminosDesdeGrafo },
    ejemplo: false,
  };
  return [...textos.filter((t) => t.clave !== CLAVE_ESTILO), fila];
}
