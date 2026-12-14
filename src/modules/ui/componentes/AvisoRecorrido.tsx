"use client";

import { useTranslations } from "next-intl";
import { useEscena } from "@/modules/escena/store";
import { btn } from "../estilos";

/** Aviso del recorrido por una carrera: parada actual y botón para detenerlo. */
export function AvisoRecorrido() {
  const t = useTranslations("Guia");
  const aviso = useEscena((s) => s.avisoTour);
  const idx = useEscena((s) => s.idx);
  if (!aviso) return null;
  const carrera = idx?.carreraPorCodigo.get(aviso.carrera)?.nombre ?? aviso.carrera;
  return (
    <div role="status" className="absolute left-1/2 top-[84px] z-20 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-3 rounded-2xl border border-tinta-3 bg-tinta/95 px-4 py-2 text-papel shadow-xl max-md:top-[120px]">
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-oro-claro">{t("recorrido", { carrera })}</p>
        <p className="truncate text-sm">{t("recorridoParada", { actual: aviso.actual, total: aviso.total, nombre: aviso.nombre })}</p>
      </div>
      <button type="button" onClick={() => useEscena.getState().detenerRecorrido()} className={`${btn.oscuro} min-h-9 shrink-0 px-3 text-sm`}>
        {t("detenerRecorrido")}
      </button>
    </div>
  );
}
