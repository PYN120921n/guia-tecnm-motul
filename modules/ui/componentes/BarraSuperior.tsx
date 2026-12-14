"use client";

import { useLocale, useTranslations } from "next-intl";
import { useAcciones } from "../acciones";
import { enfocarBusqueda } from "../foco";
import { activo, btn } from "../estilos";
import { useUi } from "../store";
import { BarraBusqueda } from "./BarraBusqueda";
import { PonchoAvatar } from "./PonchoAvatar";
import { usePathname, useRouter } from "@/i18n/navigation";

/** Barra superior: marca, buscador, modos de uso, acerca, ayuda y salida (igual que la guía original). */
export function BarraSuperior({ campus }: { campus: string }) {
  const t = useTranslations("Guia");
  const modo = useUi((s) => s.modo);
  const { inicio } = useAcciones();
  const locale = useLocale();
  const ruta = usePathname();
  const router = useRouter();
  const otroIdioma = locale === "es" ? "en" : "es";

  const salir = () => {
    inicio();
    useUi.getState().setModo("libre");
    useUi.getState().setPlano(false);
    useUi.getState().setPortada(true);
  };

  return (
    <header className="absolute inset-x-0 top-0 z-30 border-b-[3px] border-oro bg-tinta text-papel shadow-lg">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2 lg:h-16 lg:flex-nowrap lg:px-4 lg:py-0">
        <div className="flex min-w-0 items-center gap-3">
          <PonchoAvatar className="h-11 w-11 shrink-0 rounded-full bg-tinta-2 object-cover object-top ring-2 ring-oro-vivo" />
          <div className="min-w-0">
            <h1 className="truncate text-[19px] font-bold leading-tight">{t("titulo", { campus })}</h1>
            <p className="hidden truncate text-sm leading-tight text-gris-claro sm:block">{t("subtitulo")}</p>
          </div>
        </div>

        <div className="order-3 w-full lg:order-none lg:max-w-[640px] lg:flex-1">
          <BarraBusqueda />
        </div>

        <nav className="ml-auto flex items-center gap-2" aria-label={t("modos")}>
          <button
            type="button"
            aria-pressed={modo === "libre"}
            onClick={() => useUi.getState().setModo("libre")}
            className={`${btn.oscuro} ${modo === "libre" ? activo : ""} hidden sm:inline-flex`}
          >
            {t("modoLibre")}
          </button>
          <button
            type="button"
            aria-pressed={modo === "dirigida"}
            onClick={() => {
              useUi.getState().setModo("dirigida");
              enfocarBusqueda();
            }}
            className={`${btn.oscuro} ${modo === "dirigida" ? activo : ""} hidden sm:inline-flex`}
          >
            {t("modoDirigida")}
          </button>
          {/* En pantallas pequeñas los dos modos se alternan con un solo botón. */}
          <button
            type="button"
            onClick={() => useUi.getState().setModo(modo === "libre" ? "dirigida" : "libre")}
            className={`${btn.oscuro} ${activo} sm:hidden`}
          >
            {modo === "libre" ? t("modoLibre") : t("modoDirigida")}
          </button>
          <button type="button" onClick={() => useUi.getState().abrirModal("acerca")} className={`${btn.oscuro} hidden md:inline-flex`}>
            {t("acerca")}
          </button>
          <button type="button" aria-label={t("ayudaEtiqueta")} onClick={() => useUi.getState().abrirModal("ayuda")} className={`${btn.oscuro} px-0 min-w-11`}>
            {t("ayuda")}
          </button>
          <button type="button" aria-label={t("idioma")} onClick={() => router.replace(ruta, { locale: otroIdioma })} className={`${btn.oscuro} hidden px-3 xl:inline-flex`}>
            {otroIdioma.toUpperCase()}
          </button>
          <button type="button" aria-label={t("salirEtiqueta")} onClick={salir} className={btn.peligro}>
            {t("salir")}
          </button>
        </nav>
      </div>
    </header>
  );
}
