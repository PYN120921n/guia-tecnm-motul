import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { entornoPublico } from "@/lib/entorno";
import type { Database } from "./database.types";

export type ClienteGuia = SupabaseClient<Database>;

/**
 * Cliente anónimo (clave pública) para leer lo PUBLICADO: mapa, avisos, ajustes públicos.
 * Sin sesión persistente: los kioscos y la web pública no guardan cookies de seguimiento.
 * Devuelve null si Supabase no está configurado (modo demostración con los CSV).
 */
export function crearClientePublico(): ClienteGuia | null {
  const { url, anonKey } = entornoPublico();
  if (!url || !anonKey) return null;
  return createClient<Database>(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
