import Image from "next/image";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { obtenerResumenMapa } from "@/lib/resumen";
import { PALETA } from "@/modules/config";

// El estado se lee de Supabase en cada petición (no se prerenderiza).
export const dynamic = "force-dynamic";

export default async function Estado({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Inicio");
  const f = await getFormatter();
  const resumen = await obtenerResumenMapa();
  const otroIdioma = locale === "es" ? "en" : "es";

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-5 py-10">
      <header className="flex items-center gap-5">
        <Image src="/poncho/poncho.saludando.png" alt="Poncho, la mascota de los Felinos del TecNM Motul" width={120} height={162} priority className="h-auto w-24 shrink-0" />
        <div className="flex flex-col gap-1">
          <p className="text-sm font-bold uppercase tracking-wide text-oro-profundo">{t("fase")}</p>
          <h1 className="text-3xl font-bold leading-tight text-tinta">{t("titulo")}</h1>
          <p className="text-gris">{t("subtitulo")}</p>
        </div>
      </header>

      <p className="text-lg">{t("intro")}</p>

      <section aria-labelledby="estado" className="rounded-2xl border border-gris-claro bg-white p-5 shadow-sm">
        <h2 id="estado" className="mb-3 text-xl font-bold">{t("estadoTitulo")}</h2>

        {resumen.estado === "sin_configurar" && (
          <div>
            <p className="font-bold text-rojo">{t("sinConexion")}</p>
            <p className="mt-1 text-gris">{t("sinConexionAyuda")}</p>
          </div>
        )}
        {resumen.estado === "sin_mapa" && <p className="font-bold text-rojo">{t("sinMapa")}</p>}
        {resumen.estado === "error" && (
          <div>
            <p className="font-bold text-rojo">{t("errorLectura")}</p>
            <p className="mt-1 text-sm text-gris">{resumen.mensaje}</p>
          </div>
        )}
        {resumen.estado === "ok" && (
          <div className="flex flex-col gap-4">
            <p className="font-bold text-oro-profundo">● {t("conectado")}</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
              <dt className="text-gris">{t("campus")}</dt>
              <dd className="font-bold">{resumen.campus}</dd>
              <dt className="text-gris">{t("version")}</dt>
              <dd className="font-bold">
                v{resumen.version}
                {resumen.publicadaEn && (
                  <span className="ml-2 font-normal text-gris">
                    {t("publicadaEl", { fecha: f.dateTime(new Date(resumen.publicadaEn), { dateStyle: "medium", timeStyle: "short" }) })}
                  </span>
                )}
              </dd>
            </dl>

            <div>
              <h3 className="font-bold">{t("completitudTitulo")}</h3>
              <p className="mb-2 text-sm text-gris">{t("completitudAyuda")}</p>
              <ul className="flex flex-col gap-2">
                {resumen.completitud
                  .filter((c) => c.total > 0)
                  .map((c) => {
                    const pct = Math.round((c.ejemplo / c.total) * 100);
                    return (
                      <li key={c.tabla}>
                        <div className="flex justify-between text-sm">
                          <span className="font-bold">{t(`tablas.${c.tabla}` as never)}</span>
                          <span className="text-gris">
                            {t("total", { n: c.total })} · {t("ejemplos", { n: c.ejemplo })}
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-gris-claro" role="img" aria-label={`${pct}%`}>
                          <div className="h-full rounded-full bg-oro-vivo" style={{ width: `${pct}%` }} />
                        </div>
                      </li>
                    );
                  })}
              </ul>
              <p className="mt-3 text-sm text-gris">
                <span className="font-bold text-tinta">{t("grafoTitulo")}:</span>{" "}
                {t("grafo", { nodos: resumen.grafo.nodos, aristas: resumen.grafo.aristas, arboles: resumen.grafo.arboles })}
              </p>
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="paleta">
        <h2 id="paleta" className="mb-2 text-xl font-bold">{t("paletaTitulo")}</h2>
        <ul className="flex flex-wrap gap-2">
          {Object.entries(PALETA).map(([nombre, hex]) => (
            <li key={nombre} className="flex items-center gap-2 rounded-full border border-gris-claro bg-white px-3 py-1 text-sm">
              <span className="inline-block size-4 rounded-full border border-black/10" style={{ background: hex }} aria-hidden />
              <span className="font-bold">{nombre}</span>
              <span className="text-gris">{hex}</span>
            </li>
          ))}
        </ul>
      </section>

      <footer className="flex flex-wrap gap-x-6 gap-y-2">
        <Link href="/" className="font-bold text-oro-profundo underline underline-offset-4">
          {t("volver")}
        </Link>
        <Link href="/estado" locale={otroIdioma} className="font-bold text-oro-profundo underline underline-offset-4">
          {t("idioma")}
        </Link>
      </footer>
    </main>
  );
}
