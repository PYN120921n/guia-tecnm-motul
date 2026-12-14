import { createClient } from "@supabase/supabase-js";
import { entornoServidor } from "@/lib/entorno";
import type { ClienteGuia } from "./cliente-publico";
import type { Database } from "./database.types";

/**
 * Cliente con service_role: SOLO servidor (route handlers, scripts). Se salta la RLS.
 * Jamás exponerlo al navegador ni usar el prefijo NEXT_PUBLIC_ en su clave.
 */
export function crearClienteServicio(): ClienteGuia {
  const { url, serviceRoleKey } = entornoServidor();
  return createClient<Database>(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
