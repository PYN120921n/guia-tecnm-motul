import { NextResponse, type NextRequest } from "next/server";
import { almacenDePublicacion } from "@/lib/mapa/cargar";
import { COOKIE_ADMIN, contrasenaCorrecta, crearToken, limiteDeIntentos, modoAdmin, sesionValida } from "@/lib/admin/sesion";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const SIN_CACHE = { "Cache-Control": "no-store" };

/** Estado del acceso: modo, si hay sesión y dónde se guardará lo que se publique. */
export async function GET() {
  return NextResponse.json({ modo: modoAdmin(), autenticado: await sesionValida(), almacen: almacenDePublicacion() }, { headers: SIN_CACHE });
}

export async function POST(req: NextRequest) {
  const modo = modoAdmin();
  if (modo === "deshabilitado") return NextResponse.json({ error: "Administración deshabilitada: define ADMIN_PASSWORD en el servidor." }, { status: 503 });
  if (modo === "abierto") return NextResponse.json({ ok: true }, { headers: SIN_CACHE });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!limiteDeIntentos(ip)) return NextResponse.json({ error: "Demasiados intentos. Espera unos minutos." }, { status: 429 });

  const cuerpo = (await req.json().catch(() => null)) as { password?: unknown } | null;
  if (typeof cuerpo?.password !== "string" || !contrasenaCorrecta(cuerpo.password)) {
    return NextResponse.json({ error: "Contraseña incorrecta." }, { status: 401, headers: SIN_CACHE });
  }
  const { valor, caduca } = crearToken();
  const r = NextResponse.json({ ok: true }, { headers: SIN_CACHE });
  r.cookies.set(COOKIE_ADMIN, valor, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", expires: caduca });
  return r;
}

export async function DELETE() {
  const r = NextResponse.json({ ok: true }, { headers: SIN_CACHE });
  r.cookies.delete(COOKIE_ADMIN);
  return r;
}
