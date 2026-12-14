import { validarContenido, resumenCompletitud, hayErrores } from "../src/modules/datos";
import { importarOriginal } from "./lib/leer-fuentes";

// Valida data/original/*.csv sin base de datos: referencias, geometría y grafo.
const { contenido, hallazgos } = importarOriginal(process.env.NEXT_PUBLIC_CAMPUS_SLUG || "itsm");
const todos = [...hallazgos, ...validarContenido(contenido)];

console.log("Contenido de data/original:");
for (const f of resumenCompletitud(contenido)) {
  console.log(`  ${f.tabla.padEnd(16)} ${String(f.total).padStart(4)} filas · ${String(f.ejemplo).padStart(3)} marcadas EJEMPLO`);
}
console.log(`  ${"grafo_nodos".padEnd(16)} ${String(contenido.grafo.nodos.length).padStart(4)} · aristas ${contenido.grafo.aristas.length} · árboles ${contenido.arboles.length}`);

if (todos.length === 0) {
  console.log("\n✔ Sin hallazgos.");
} else {
  console.log("");
  for (const h of todos) console.log(`[${h.severidad}] ${h.codigo}: ${h.mensaje}`);
}
process.exit(hayErrores(todos) ? 1 : 0);
