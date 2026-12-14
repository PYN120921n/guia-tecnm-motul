/**
 * Genera public/mapa-demo.json: el mapa original (data/original/*.csv) con la forma de public.mapa_publicado().
 * Es el mapa que la guía muestra cuando no hay Supabase ni mapa publicado desde el administrador.
 *
 *   npm run datos:snapshot
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MapaPublicadoSchema, escribirEstilo, hayErrores, validarContenido, type MapaPublicado } from "../src/modules/datos";
import { importarOriginal } from "./lib/leer-fuentes";
import { CAMPUS_ITSM } from "./lib/sembrar";
import { uuid5 } from "./lib/uuid5";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const { contenido, hallazgos: deImportacion } = importarOriginal(CAMPUS_ITSM.slug);
const hallazgos = [...deImportacion, ...validarContenido(contenido)];
if (hayErrores(hallazgos)) {
  console.error(hallazgos.filter((h) => h.severidad === "error"));
  throw new Error("Los datos de origen tienen errores: no se genera el snapshot.");
}

const mapa: MapaPublicado = MapaPublicadoSchema.parse({
  ...contenido,
  // El suelo del campus original usa la capa de caminos dibujada a partir del croquis.
  textos: escribirEstilo(contenido.textos, { caminosCapa: "/texturas/caminos.webp", caminosDesdeGrafo: false }),
  version: { id: uuid5("version:itsm:demo"), numero: 1, estado: "publicada", publicada_en: null, huella: null, georreferencia: null },
  campus: { id: uuid5("campus:itsm"), ...CAMPUS_ITSM, idiomas: [...CAMPUS_ITSM.idiomas] },
});

const salida = join(raiz, "public", "mapa-demo.json");
mkdirSync(dirname(salida), { recursive: true });
writeFileSync(salida, JSON.stringify(mapa) + "\n", "utf8");
console.log(`mapa-demo.json: ${mapa.edificios.length} edificios, ${mapa.espacios.length} espacios, ${mapa.grafo.nodos.length} nodos, ${mapa.arboles.length} árboles`);
