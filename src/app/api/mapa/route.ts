import { NextResponse } from "next/server";
import { cargarMapaServidor } from "@/lib/mapa/cargar";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Mapa publicado que ve el visitante (Supabase → archivo del administrador → demostración). */
export async function GET() {
  try {
    const r = await cargarMapaServidor();
    return NextResponse.json(r, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "No se pudo leer el mapa." }, { status: 502 });
  }
}
