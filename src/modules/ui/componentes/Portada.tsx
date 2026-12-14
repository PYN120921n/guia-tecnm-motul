"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { camaraApi } from "@/modules/camara/api";
import { CATEGORIA_COLOR, CATEGORIAS_VISIBLES } from "@/modules/config";
import { useDialogo } from "@/modules/dialogo/store";
import { activo, btn } from "../estilos";
import { enfocarBusqueda } from "../foco";
import { useUi } from "../store";
import { IconoCerrar } from "./Iconos";
import { PonchoAvatar } from "./PonchoAvatar";

// El retrato 3D usa su propio lienzo: solo existe mientras la portada está abierta.
const PonchoRetrato = dynamic(() => import("@/modules/poncho/PonchoRetrato"), { ssr: false });

interface Props {
  campus: string;
  institucion: string;
  hayEjemplos: boolean;
}

/** Portada de bienvenida sobre la maqueta que gira: presenta a Poncho y da acceso a los modos y a la información. */
export function Portada({ campus, institucion, hayEjemplos }: Props) {
  const t = useTranslations();
  const abierta = useUi((s) => s.portada);
  const ref = useRef<HTMLDialogElement>(null);
  const [retratoListo, setRetratoListo] = useState(false);
  const alCargar = useCallback(() => setRetratoListo(true), []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierta && !d.open) d.showModal();
    else if (!abierta && d.open) d.close();
  }, [abierta]);

  const entrar = (modo: "libre" | "dirigida") => {
    const ui = useUi.getState();
    ui.setModo(modo);
    ui.setPortada(false);
    camaraApi.actual?.vista("general");
    useDialogo.getState().decir(t(modo === "libre" ? "Ruta.dialogos.bienvenida" : "Ruta.dialogos.dirigida"));
    if (modo === "dirigida") window.setTimeout(enfocarBusqueda, 150);
  };
  const abrir = (m: "acerca" | "mision" | "carreras" | "ayuda") => useUi.getState().abrirModal(m);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="portada-titulo"
      onCancel={(e) => {
        e.preventDefault();
        entrar("libre");
      }}
    >
      {abierta ? (
        <div className="relative grid max-h-[calc(100dvh-24px)] w-[min(1020px,calc(100vw-24px))] overflow-y-auto rounded-[28px] border-b-8 border-oro-vivo bg-tinta/[0.97] text-papel shadow-2xl scroll-fino md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <button type="button" onClick={() => entrar("libre")} aria-label={t("Portada.cerrar")} className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-lg bg-tinta-2 text-papel hover:bg-tinta-3">
            <IconoCerrar />
          </button>

          <div className="relative min-h-[230px] md:min-h-[540px]">
            <PonchoAvatar pose="saludando" alt={t("Portada.ponchoAlt")} className={`absolute inset-0 m-auto h-[88%] w-auto max-w-full object-contain transition-opacity duration-500 ${retratoListo ? "opacity-0" : "opacity-100"}`} />
            <div className={`absolute inset-0 transition-opacity duration-500 ${retratoListo ? "opacity-100" : "opacity-0"}`}>
              <PonchoRetrato pose="saludar" alCargar={alCargar} />
            </div>
          </div>

          <div className="flex flex-col gap-3 p-6 pt-2 md:p-9 md:pl-2 md:pr-14">
            <p className="text-[15px] font-bold tracking-wide text-oro-vivo">{t("Portada.eyebrow")}</p>
            <h2 id="portada-titulo" className="text-[34px] font-bold leading-tight text-oro-claro md:text-[40px]">
              {t("Portada.titulo", { campus })}
            </h2>
            <p className="-mt-1 text-lg text-gris-claro">{institucion}</p>
            <p className="mt-1 text-lg leading-snug">{t("Portada.texto1")}</p>
            <p className="text-base leading-snug text-gris-claro">{t("Portada.texto2")}</p>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-oro-vivo">{t("Portada.puedesBuscar")}</span>
              {CATEGORIAS_VISIBLES.map((c) => (
                <span key={c} className="rounded-full px-2.5 py-0.5 text-xs font-bold text-white" style={{ backgroundColor: CATEGORIA_COLOR[c] }}>
                  {t(`Categorias.${c}`)}
                </span>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap gap-2.5">
              <button type="button" onClick={() => entrar("libre")} className={`${btn.primario} ${activo}`} autoFocus>
                {t("Portada.explorar")}
              </button>
              <button type="button" onClick={() => entrar("dirigida")} className={btn.contorno}>
                {t("Portada.dirigida")}
              </button>
              <button type="button" onClick={() => abrir("acerca")} className={btn.oscuro}>
                {t("Portada.datos")}
              </button>
              <button type="button" onClick={() => abrir("mision")} className={btn.oscuro}>
                {t("Portada.mision")}
              </button>
              <button type="button" onClick={() => abrir("carreras")} className={btn.oscuro}>
                {t("Portada.carreras")}
              </button>
              <button type="button" onClick={() => abrir("ayuda")} className={btn.oscuro}>
                {t("Portada.controles")}
              </button>
            </div>
            {hayEjemplos ? <p className="mt-1 text-xs text-gris-claro">{t("Guia.ejemploAviso")}</p> : null}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
