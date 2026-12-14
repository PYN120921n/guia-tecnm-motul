import { existsSync, writeFileSync } from "node:fs";
import pg from "pg";

// Genera docs/DICCIONARIO_DATOS.md desde la base de datos (tablas, columnas, políticas RLS, funciones).
// Uso: npm run docs:diccionario   (requiere SUPABASE_DB_URL; con Supabase local es la que imprime "supabase status")
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const conexion = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const db = new pg.Client({ connectionString: conexion });
await db.connect();

const tablas = await db.query<{ tabla: string; comentario: string | null }>(
  `select c.relname as tabla, obj_description(c.oid, 'pg_class') as comentario
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' order by c.relname`,
);
const columnas = await db.query<{ tabla: string; columna: string; tipo: string; nulo: boolean; def: string | null; generada: boolean; comentario: string | null }>(
  `select c.relname as tabla, a.attname as columna, format_type(a.atttypid, a.atttypmod) as tipo,
          not a.attnotnull as nulo, pg_get_expr(d.adbin, d.adrelid) as def,
          a.attgenerated <> '' as generada, col_description(c.oid, a.attnum) as comentario
     from pg_attribute a
     join pg_class c on c.oid = a.attrelid
     join pg_namespace n on n.oid = c.relnamespace
     left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
    where n.nspname = 'public' and c.relkind = 'r' and a.attnum > 0 and not a.attisdropped
    order by c.relname, a.attnum`,
);
const politicas = await db.query<{ tabla: string; politica: string; cmd: string; roles: string }>(
  `select tablename as tabla, policyname as politica, cmd, array_to_string(roles, ', ') as roles
     from pg_policies where schemaname = 'public' order by tablename, policyname`,
);
const enums = await db.query<{ nombre: string; valores: string }>(
  `select t.typname as nombre, string_agg(e.enumlabel, ' · ' order by e.enumsortorder) as valores
     from pg_type t join pg_enum e on e.enumtypid = t.oid join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' group by t.typname order by t.typname`,
);
const funciones = await db.query<{ firma: string; comentario: string | null }>(
  `select p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' as firma, obj_description(p.oid, 'pg_proc') as comentario
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f' and obj_description(p.oid, 'pg_proc') is not null order by p.proname`,
);
await db.end();

const esc = (s: string | null | undefined) => (s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const salida: string[] = [
  "# Diccionario de datos",
  "",
  "> Generado con `npm run docs:diccionario` a partir de la base de datos; no editar a mano.",
  "> Los comentarios provienen de `supabase/migrations/*_comentarios.sql`.",
  "",
  "Convenciones: nombres en español y snake_case; el contenido del mapa lleva `campus_id` + `version_id`",
  "(clave primaria compuesta que empieza por `version_id`); coordenadas en unidades del croquis base",
  "(1 unidad = 1 px ≈ 0.25 m, x = este, y = sur).",
  "",
  "## Tablas",
  "",
];
for (const t of tablas.rows) {
  salida.push(`### \`${t.tabla}\``, "", esc(t.comentario) || "_Sin descripción._", "");
  salida.push("| Columna | Tipo | Nulo | Por defecto | Notas |", "|---|---|---|---|---|");
  for (const c of columnas.rows.filter((x) => x.tabla === t.tabla)) {
    const notas = [c.generada ? "generada" : "", c.comentario ?? ""].filter(Boolean).join(" · ");
    salida.push(`| \`${c.columna}\` | ${esc(c.tipo)} | ${c.nulo ? "sí" : "no"} | ${c.def ? `\`${esc(c.def)}\`` : ""} | ${esc(notas)} |`);
  }
  salida.push("");
}
salida.push("## Tipos enumerados", "", "| Tipo | Valores |", "|---|---|");
for (const e of enums.rows) salida.push(`| \`${e.nombre}\` | ${esc(e.valores)} |`);
salida.push("", "## Funciones documentadas", "", "| Función | Qué hace |", "|---|---|");
for (const f of funciones.rows) salida.push(`| \`${esc(f.firma)}\` | ${esc(f.comentario)} |`);
salida.push("", "## Políticas RLS (matriz de permisos)", "", "| Tabla | Política | Comando | Roles |", "|---|---|---|---|");
for (const p of politicas.rows) salida.push(`| \`${p.tabla}\` | ${p.politica} | ${p.cmd} | ${esc(p.roles)} |`);
salida.push("");

writeFileSync("docs/DICCIONARIO_DATOS.md", salida.join("\n"));
console.log(`docs/DICCIONARIO_DATOS.md: ${tablas.rows.length} tablas, ${politicas.rows.length} políticas`);
