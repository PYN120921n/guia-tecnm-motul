"use client";

import { useTranslations } from "next-intl";
import { camaraApi, type VistaNombre } from "@/modules/camara/api";
import { activo, btn } from "../estilos";
import { useAcciones } from "../acciones";
import { useUi } from "../store";
import { Brujula } from "./Brujula";
import { IconoAerea, IconoCasa, IconoCubo, IconoEtiqueta, IconoMapa, IconoMas, IconoMenos, IconoPerfil } from "./Iconos";

const lado = `${btn.oscuro} w-11 justify-center px-0 md:w-[132px] md:justify-start md:px-3 min-h-10 text-sm shadow-md shadow-black/20`;

/** Barra de vistas (izquierda): 3D, aérea, perfil, etiquetas, croquis plano e inicio, más zoom y brújula. */
export function BarraLateral() {
  const t = useTranslations("Guia");
  const etiquetas = useUi((s) => s.etiquetas);
  const plano = useUi((s) => s.plano);
  const { inicio } = useAcciones();

  const vista = (n: VistaNombre) => {
    useUi.getState().setPlano(false);
    camaraApi.actual?.vista(n);
  };
  const vistas: Array<[VistaNombre, string, typeof IconoCubo]> = [
    ["general", "vista3d", IconoCubo],
    ["aerea", "vistaAerea", IconoAerea],
    ["perfil", "vistaPerfil", IconoPerfil],
  ];

  return (
    <div className="absolute left-3 top-[104px] z-20 flex flex-col gap-1.5 sm:top-[84px] lg:top-[84px] max-lg:top-[112px]">
      <nav aria-label={t("vistas")} className="flex flex-col gap-1.5">
        {vistas.map(([id, clave, Icono]) => (
          <button key={id} type="button" onClick={() => vista(id)} className={lado} title={t(clave)}>
            <Icono className="h-5 w-5 shrink-0" />
            <span className="hidden md:inline">{t(clave)}</span>
            <span className="sr-only md:hidden">{t(clave)}</span>
          </button>
        ))}
        <button type="button" aria-pressed={etiquetas} onClick={() => useUi.getState().alternarEtiquetas()} className={`${lado} ${etiquetas ? activo : ""}`} title={t("etiquetas")}>
          <IconoEtiqueta className="h-5 w-5 shrink-0" />
          <span className="hidden md:inline">{t("etiquetas")}</span>
          <span className="sr-only md:hidden">{t("etiquetas")}</span>
        </button>
        <button type="button" aria-pressed={plano} onClick={() => useUi.getState().alternarPlano()} className={`${lado} ${plano ? activo : ""}`} title={t("croquis")}>
          <IconoMapa className="h-5 w-5 shrink-0" />
          <span className="hidden md:inline">{t("croquis")}</span>
          <span className="sr-only md:hidden">{t("croquis")}</span>
        </button>
        <button type="button" onClick={inicio} className={lado} title={t("inicio")}>
          <IconoCasa className="h-5 w-5 shrink-0" />
          <span className="hidden md:inline">{t("inicio")}</span>
          <span className="sr-only md:hidden">{t("inicio")}</span>
        </button>
      </nav>

      <div className="flex gap-1.5" role="group" aria-label="Zoom">
        <button type="button" aria-label={t("acercar")} onClick={() => camaraApi.actual?.zoom(-1.5)} className={`${btn.oscuro} min-h-10 w-11 px-0 shadow-md shadow-black/20`}>
          <IconoMas />
        </button>
        <button type="button" aria-label={t("alejar")} onClick={() => camaraApi.actual?.zoom(1.5)} className={`${btn.oscuro} min-h-10 w-11 px-0 shadow-md shadow-black/20`}>
          <IconoMenos />
        </button>
      </div>
      <Brujula />
    </div>
  );
}
