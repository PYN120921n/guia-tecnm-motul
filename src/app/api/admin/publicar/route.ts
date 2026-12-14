import { NextResponse, type NextRequest } from "next/server";
import { sesionValida } from "@/lib/admin/sesion";
import { entornoPublico } from "@/lib/entorno";
import { almacenDePublicacion, borrarMapaDeArchivo, guardarMapaEnArchivo, leerMapaDeArchivo } from "@/lib/mapa/cargar";
import { crearClienteServicio } from "@/lib/supabase/cliente-servicio";
import { ErrorPublicacion, publicarEnSupabase } from "@/lib/supabase/publicar";
import { MapaPublicadoSchema, hayErrores, validarContenido } from "@/modules/datos";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 12 * 1024 * 1024;
const SIN_CACHE = { "Cache-Control": "no-store" };

/** Publica el mapa editado: valida, y lo guarda en Supabase (si hay clave de servicio) o en data/runtime/mapa.json. */
export async function POST(req: NextRequest) {
  if (!(await sesionValida())) return NextResponse.json({ error: "Sin sesión de administrador." }, { status: 401, headers: SIN_CACHE });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) return NextResponse.json({ error: "El mapa es demasiado grande." }, { status: 413 });

  const cuerpo = (await req.json().catch(() => null)) as { mapa?: unknown; notas?: unknown } | null;
  const analisis = MapaPublicadoSchema.safeParse(cuerpo?.mapa);
  if (!analisis.success) {
    return NextResponse.json({ error: "El mapa no tiene el formato esperado.", detalle: analisis.error.issues.slice(0, 8).map((i) => `${i.path.join(".")}: ${i.message}`) }, { status: 400 });
  }
  const hallazgos = validarContenido(analisis.data);
  if (hayErrores(hallazgos)) return NextResponse.json({ error: "El mapa tiene errores que impiden publicarlo.", hallazgos }, { status: 422, headers: SIN_CACHE });

  const notas = typeof cuerpo?.notas === "string" && cuerpo.notas.trim() ? cuerpo.notas.trim().slice(0, 300) : "Publicado desde el administrador";
  try {
    if (almacenDePublicacion() === "supabase") {
      const { numero } = await publicarEnSupabase(crearClienteServicio(), entornoPublico().campusSlug, analisis.data, notas);
      return NextResponse.json({ ok: true, almacen: "supabase", version: numero, hallazgos }, { headers: SIN_CACHE });
    }
    const previo = await leerMapaDeArchivo();
    const numero = (previo?.version.numero ?? analisis.data.version.numero) + 1;
    const mapa = { ...analisis.data, version: { ...analisis.data.version, numero, estado: "publicada" as const, publicada_en: new Date().toISOString() } };
    await guardarMapaEnArchivo(mapa);
    return NextResponse.json({ ok: true, almacen: "archivo", version: numero, hallazgos }, { headers: SIN_CACHE });
  } catch (e) {
    const mensaje = e instanceof ErrorPublicacion ? e.message : "No se pudo guardar el mapa en el servidor (¿carpeta de solo lectura?). Descarga el JSON y colócalo en public/mapa-demo.json.";
    console.error(e);
    return NextResponse.json({ error: mensaje }, { status: 500, headers: SIN_CACHE });
  }
}

/** Quita el mapa publicado en archivo: la guía vuelve a mostrar el mapa de demostración. */
export async function DELETE() {
  if (!(await sesionValida())) return NextResponse.json({ error: "Sin sesión de administrador." }, { status: 401, headers: SIN_CACHE });
  if (almacenDePublicacion() !== "archivo") return NextResponse.json({ error: "Con Supabase no hay un archivo que restaurar." }, { status: 400, headers: SIN_CACHE });
  await borrarMapaDeArchivo();
  return NextResponse.json({ ok: true }, { headers: SIN_CACHE });
}
