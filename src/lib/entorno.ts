import { z } from "zod";

/**
 * Variables de entorno validadas con Zod. Las NEXT_PUBLIC_* se leen con acceso
 * literal para que Next.js las incruste en el cliente.
 */

const EsquemaPublico = z.object({
  url: z.url().optional(),
  anonKey: z.string().min(10).optional(),
  campusSlug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
});

export type EntornoPublico = z.infer<typeof EsquemaPublico>;

export function entornoPublico(): EntornoPublico {
  return EsquemaPublico.parse({
    url: emptyAUndefined(process.env.NEXT_PUBLIC_SUPABASE_URL),
    anonKey: emptyAUndefined(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    campusSlug: emptyAUndefined(process.env.NEXT_PUBLIC_CAMPUS_SLUG) ?? "itsm",
  });
}

/** ¿Hay conexión a Supabase configurada (URL + clave pública)? */
export function supabaseConfigurado(e: EntornoPublico = entornoPublico()): boolean {
  return Boolean(e.url && e.anonKey);
}

const EsquemaServidor = z.object({
  url: z.url(),
  serviceRoleKey: z.string().min(10),
  rateLimitSalt: z.string().min(8).default("cambia-esto"),
});

/** Solo servidor: nunca importar desde componentes de cliente. */
export function entornoServidor() {
  return EsquemaServidor.parse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    rateLimitSalt: emptyAUndefined(process.env.RATE_LIMIT_SALT),
  });
}

function emptyAUndefined(v: string | undefined): string | undefined {
  return v && v.trim() !== "" ? v.trim() : undefined;
}
