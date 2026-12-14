import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SignJWT } from "jose";
import pg from "pg";
import type { Database } from "@/lib/supabase/database.types";
import { sembrar } from "../../scripts/lib/sembrar";
import { uuid5 } from "../../scripts/lib/uuid5";

export type Cliente = SupabaseClient<Database>;
export type RolPrueba = "superadmin" | "editor_mapas" | "editor_contenido" | "solo_lectura" | "sin_rol";

export const SLUG = "itsm";

function requerida(nombre: string): string {
  const v = process.env[nombre];
  if (!v) throw new Error(`Falta la variable ${nombre}: ejecuta las pruebas con una base Supabase (ver docs/PRUEBAS.md)`);
  return v;
}

const opcionesAuth = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } } as const;

export function servicio(): Cliente {
  return createClient<Database>(requerida("SUPABASE_URL"), requerida("SUPABASE_SERVICE_ROLE_KEY"), opcionesAuth);
}

export function anonimo(): Cliente {
  return createClient<Database>(requerida("SUPABASE_URL"), requerida("SUPABASE_ANON_KEY"), opcionesAuth);
}

/** Cliente que actúa como un usuario autenticado (JWT HS256 firmado con el secreto del entorno). */
export async function comoUsuario(usuarioId: string, opciones: { aal?: "aal1" | "aal2" } = {}): Promise<Cliente> {
  const secreto = new TextEncoder().encode(requerida("SUPABASE_JWT_SECRET"));
  const jwt = await new SignJWT({ role: "authenticated", sub: usuarioId, aal: opciones.aal ?? "aal2", email: `${usuarioId}@prueba.local` })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(secreto);
  return createClient<Database>(requerida("SUPABASE_URL"), requerida("SUPABASE_ANON_KEY"), {
    ...opcionesAuth,
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });
}

export interface Entorno {
  campusId: string;
  usuarios: Record<RolPrueba, string>;
}

const ROLES: ReadonlyArray<Exclude<RolPrueba, "sin_rol">> = ["superadmin", "editor_mapas", "editor_contenido", "solo_lectura"];

/** Siembra el campus (idempotente) y crea usuarios de prueba con sus roles. */
export async function prepararEntorno(): Promise<Entorno> {
  const s = servicio();
  const r = await sembrar(s, { campusSlug: SLUG, publicar: true });
  const campusId = r.campusId;

  const usuarios = Object.fromEntries(
    [...ROLES, "sin_rol" as const].map((rol) => [rol, uuid5(`prueba:${rol}@prueba.local`)]),
  ) as Record<RolPrueba, string>;

  // Los usuarios viven en auth.users (GoTrue); en pruebas se insertan directo.
  const db = new pg.Client({ connectionString: requerida("SUPABASE_DB_URL") });
  await db.connect();
  try {
    for (const [rol, id] of Object.entries(usuarios)) {
      await db.query("insert into auth.users (id, email) values ($1, $2) on conflict (id) do nothing", [id, `${rol}@prueba.local`]);
    }
  } finally {
    await db.end();
  }

  const existentes = await s.from("roles").select("usuario_id,rol").eq("campus_id", campusId);
  if (existentes.error) throw existentes.error;
  for (const rol of ROLES) {
    const ya = (existentes.data ?? []).some((x) => x.usuario_id === usuarios[rol] && x.rol === rol);
    if (!ya) {
      const ins = await s.from("roles").insert({ usuario_id: usuarios[rol], campus_id: campusId, rol });
      if (ins.error) throw ins.error;
    }
  }
  return { campusId, usuarios };
}

export async function versionBorrador(campusId: string): Promise<{ id: string; numero: number }> {
  const r = await servicio().from("mapa_versiones").select("id,numero").eq("campus_id", campusId).eq("estado", "borrador").single();
  if (r.error) throw r.error;
  return r.data;
}

export async function versionPublicada(campusId: string): Promise<{ id: string; numero: number }> {
  const c = await servicio().from("campus").select("version_publicada_id").eq("id", campusId).single();
  if (c.error || !c.data.version_publicada_id) throw c.error ?? new Error("campus sin versión publicada");
  const v = await servicio().from("mapa_versiones").select("id,numero").eq("id", c.data.version_publicada_id).single();
  if (v.error) throw v.error;
  return v.data;
}
