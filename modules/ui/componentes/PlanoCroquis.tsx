"use client";

import { useTranslations } from "next-intl";
import { useMundo } from "@/modules/escena/mundo";
import { useEscena } from "@/modules/escena/store";
import { btn } from "../estilos";
import { useUi } from "../store";
import { IconoCerrar } from "./Iconos";
import { PlanoSvg } from "./PlanoSvg";

/** «Croquis plano»: el campus en 2D con nombres; tocar un edificio lo selecciona y regresa a la maqueta. */
export function PlanoCroquis() {
  const t = useTranslations();
  const idx = useEscena((s) => s.idx);
  const seleccion = useEscena((s) => s.seleccion.edificio);
  const arboles = useMundo((s) => s.arboles);
  const nodos = useMundo((s) => s.nodos);
  const aristas = useMundo((s) => s.aristas);
  if (!idx) return null;

  const elegir = (codigo: string) => {
    useUi.getState().setPlano(false);
    useEscena.getState().seleccionarEdificio(codigo);
  };

  return (
    <section aria-label={t("Plano.titulo")} className="sobre-claro absolute inset-x-0 bottom-0 top-[70px] z-[15] flex flex-col bg-papel/97 pl-0 text-tinta md:pl-[160px]">
      <div className="flex items-center justify-between gap-3 px-4 py-2">
        <div>
          <h2 className="text-lg font-bold text-oro-profundo">{t("Plano.titulo")}</h2>
          <p className="text-sm text-gris">{t("Plano.ayuda")}</p>
        </div>
        <button type="button" onClick={() => useUi.getState().setPlano(false)} className={btn.claro}>
          <IconoCerrar className="h-4 w-4" />
          {t("Plano.cerrar")}
        </button>
      </div>
      <div className="min-h-0 flex-1 px-3 pb-3">
        <PlanoSvg
          idx={idx}
          arboles={arboles}
          nodos={nodos}
          aristas={aristas}
          etiquetas
          resaltado={seleccion}
          onElegir={elegir}
          nombreEntrada={t("Plano.entrada")}
          titulo={t("Plano.titulo")}
          className="h-full w-full rounded-xl border border-gris-claro bg-white shadow-inner"
        />
      </div>
    </section>
  );
}
