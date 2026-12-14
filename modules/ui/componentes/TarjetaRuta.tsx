"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { useDialogo } from "@/modules/dialogo/store";
import { useEscena } from "@/modules/escena/store";
import { rutaVivo, useRuta, type Paso, type Velocidad } from "@/modules/ruta";
import { useAcciones } from "../acciones";
import { activo, btn } from "../estilos";
import { IconoCerrar, IconoPausa, IconoPlay, IconoRepetir, IconoSeguir } from "./Iconos";

function textoPaso(t: ReturnType<typeof useTranslations>, p: Paso, destino: string): string {
  const metros = Math.max(1, Math.round(p.metros));
  return t(`pasos.${p.tipo}`, { metros, destino });
}

/** Tarjeta de la ruta guiada: resumen, avance, controles de Poncho (pausa, velocidad, repetir, seguir) e indicaciones. */
export function TarjetaRuta() {
  const t = useTranslations("Ruta");
  const tp = useTranslations("Panel");
  const plan = useRuta((s) => s.plan);
  const estado = useRuta((s) => s.estado);
  const velocidad = useRuta((s) => s.velocidad);
  const seguir = useRuta((s) => s.seguir);
  const { detenerRuta } = useAcciones();
  const barra = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!plan) return;
    let raf = 0;
    const paso = () => {
      if (barra.current) barra.current.style.transform = `scaleX(${Math.min(1, rutaVivo.s / Math.max(1, plan.largo))})`;
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [plan]);

  // Al llegar: Poncho lo celebra y se muestra la información del lugar.
  useEffect(() => {
    if (estado !== "llegada" || !plan) return;
    const d = plan.destino;
    useDialogo.getState().decir(t("dialogos.llegamos", { destino: d.nombre }));
    const e = useEscena.getState();
    if (d.espacio) e.seleccionarEspacio(d.espacio.codigo);
    else e.seleccionarEdificio(d.edificio.codigo);
  }, [estado, plan, t]);

  if (!plan || estado === "inactiva") return null;
  const d = plan.destino;
  const planta = d.espacio && d.edificio.pisos > 1 ? t("planta", { planta: tp(d.piso === 1 ? "etiquetas.plantaBaja" : "etiquetas.plantaAlta").toLowerCase() }) : "";
  const terminada = estado === "llegada";

  return (
    <section aria-label={t("titulo", { destino: d.nombre })} className="absolute bottom-14 left-1/2 z-20 w-[min(580px,calc(100vw-1.5rem))] -translate-x-1/2 rounded-2xl border border-tinta-3 bg-tinta/[0.97] p-4 text-papel shadow-2xl max-md:bottom-3 md:left-[calc(50%+60px)]">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold text-oro-claro">{terminada ? t("llegada") + " · " + d.nombre : t("titulo", { destino: d.nombre })}</h2>
          <p className="text-sm text-gris-claro">
            {t("resumen", { metros: Math.round(plan.metros), minutos: plan.minutos })}
            {planta ? ` · ${planta}` : ""}
          </p>
        </div>
        <button type="button" onClick={detenerRuta} aria-label={t("cerrar")} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-tinta-2 hover:bg-tinta-3">
          <IconoCerrar className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-tinta-3" role="presentation">
        <div ref={barra} className="h-full origin-left rounded-full bg-oro-vivo" style={{ transform: "scaleX(0)" }} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {terminada ? (
          <button type="button" onClick={() => useRuta.getState().repetir()} className={`${btn.primario} min-h-10`}>
            <IconoRepetir className="h-4 w-4" />
            {t("repetir")}
          </button>
        ) : (
          <button type="button" onClick={() => useRuta.getState().alternarPausa()} className={`${btn.primario} min-h-10`}>
            {estado === "caminando" ? <IconoPausa className="h-4 w-4" /> : <IconoPlay className="h-4 w-4" />}
            {estado === "caminando" ? t("pausar") : t("continuar")}
          </button>
        )}
        <div role="group" aria-label={t("velocidad", { n: velocidad })} className="flex overflow-hidden rounded-lg ring-1 ring-tinta-3">
          {([1, 2, 3] as Velocidad[]).map((v) => (
            <button key={v} type="button" aria-pressed={velocidad === v} onClick={() => useRuta.getState().fijarVelocidad(v)} className={`min-h-10 px-3 text-sm font-bold ${velocidad === v ? activo : "bg-tinta-2 hover:bg-tinta-3"}`}>
              {v}×
            </button>
          ))}
        </div>
        <button type="button" aria-pressed={seguir} onClick={() => useRuta.getState().alternarSeguir()} className={`${btn.oscuro} min-h-10 ${seguir ? activo : ""}`}>
          <IconoSeguir className="h-4 w-4" />
          {t("seguir")}
        </button>
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-bold text-oro-claro">{t("titulo", { destino: d.nombre })}</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-5 marker:text-oro-vivo">
          {plan.pasos.map((p, i) => (
            <li key={i}>{textoPaso(t, p, d.nombre)}</li>
          ))}
        </ol>
      </details>
    </section>
  );
}
