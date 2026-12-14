import { NextResponse } from "next/server";
import { supabaseConfigurado } from "@/lib/entorno";

export const dynamic = "force-dynamic";

/** Comprobación de vida para despliegues, CI y pruebas de humo. No expone secretos. */
export function GET() {
  return NextResponse.json(
    { ok: true, app: "guia-3d-itsm", sprint: 2, supabaseConfigurado: supabaseConfigurado() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
