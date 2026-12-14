import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types";
import { hayErrores } from "../src/modules/datos";
import { importarOriginal } from "./lib/leer-fuentes";
import { ErrorSembrado, sembrar } from "./lib/sembrar";
import { validarContenido } from "../src/modules/datos";

// Uso: npm run db:seed -- [--campus itsm] [--dry-run] [--solo-borrador] [--reemplazar]
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const { values } = parseArgs({
  options: {
    campus: { type: "string", default: process.env.NEXT_PUBLIC_CAMPUS_SLUG || "itsm" },
    "dry-run": { type: "boolean", default: false },
    "solo-borrador": { type: "boolean", default: false },
    reemplazar: { type: "boolean", default: false },
    ayuda: { type: "boolean", default: false },
  },
});

if (values.ayuda) {
  console.log(`Siembra el campus desde data/original/*.csv

  --campus <slug>     Campus a sembrar (por defecto "itsm")
  --dry-run           Solo valida los CSV y muestra el resumen (no necesita base de datos)
  --solo-borrador     No publica: deja el contenido en el borrador
  --reemplazar        Si el campus ya tiene versiones, reemplaza el borrador con los CSV

Variables: NEXT_PUBLIC_SUPABASE_URL (o SUPABASE_URL) y SUPABASE_SERVICE_ROLE_KEY (.env.local).`);
  process.exit(0);
}

const slug = values.campus as string;

try {
  if (values["dry-run"]) {
    const { contenido, hallazgos } = importarOriginal(slug);
    const todos = [...hallazgos, ...validarContenido(contenido)];
    console.log(`Campus «${slug}»: ${contenido.edificios.length} edificios, ${contenido.espacios.length} espacios, ${contenido.grafo.nodos.length} nodos, ${contenido.grafo.aristas.length} aristas`);
    for (const h of todos) console.log(`  [${h.severidad}] ${h.codigo}: ${h.mensaje}`);
    process.exit(hayErrores(todos) ? 1 : 0);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !clave) {
    console.error("Faltan NEXT_PUBLIC_SUPABASE_URL (o SUPABASE_URL) y SUPABASE_SERVICE_ROLE_KEY. Copia .env.example a .env.local.");
    process.exit(2);
  }
  const cliente = createClient<Database>(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });
  const r = await sembrar(cliente, {
    campusSlug: slug,
    publicar: !values["solo-borrador"],
    reemplazarBorrador: values.reemplazar,
    log: (m) => console.log(`  · ${m}`),
  });
  console.log(r.omitido ? "Sin cambios (ya sembrado)." : `Listo. Versión publicada: ${r.versionPublicadaId ?? "(solo borrador)"}`);
} catch (e) {
  if (e instanceof ErrorSembrado) {
    console.error(`✗ ${e.message}`);
    for (const h of e.hallazgos.filter((x) => x.severidad === "error")) console.error(`  - ${h.codigo}: ${h.mensaje}`);
  } else {
    console.error(e);
  }
  process.exit(1);
}
