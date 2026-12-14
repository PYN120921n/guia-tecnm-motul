/**
 * Sinónimos y alias de búsqueda del original (Datos.alternativas()).
 * Pares [término, alternativa] ya normalizados (sin acentos, minúsculas).
 * En el sistema nuevo viven en la tabla "sinonimos" y son editables desde el admin.
 */
export const SINONIMOS_BASE: ReadonlyArray<readonly [string, string]> = [
  ["director", "direccion"],
  ["directora", "direccion"],
  ["subdirector", "subdireccion"],
  ["subdirectora", "subdireccion"],
  ["profesor", "docente"],
  ["profesores", "docente"],
  ["profesora", "docente"],
  ["profe", "docente"],
  ["maestro", "docente"],
  ["maestros", "docente"],
  ["maestra", "docente"],
  ["bano", "sanitarios"],
  ["banos", "sanitarios"],
  ["wc", "sanitarios"],
  ["sanitario", "sanitarios"],
  ["comedor", "cafeteria"],
  ["comida", "cafeteria"],
  ["cafe", "cafeteria"],
  ["biblioteca", "centro de informacion"],
  ["libros", "centro de informacion"],
  ["jefe", "jefatura"],
  ["jefa", "jefatura"],
  ["deporte", "cancha"],
  ["deporte", "extraescolar"],
  ["deportes", "cancha"],
  ["deportes", "extraescolar"],
  ["estacionar", "estacionamiento"],
  ["parking", "estacionamiento"],
];
