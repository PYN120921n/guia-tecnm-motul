"use client";

import { useTranslations } from "next-intl";
import { btn } from "../estilos";
import { PonchoAvatar } from "./PonchoAvatar";

/** Pantalla de carga mientras llega el mapa y se prepara la maqueta. */
export function Cargando() {
  const t = useTranslations("Guia");
  return (
    <main className="cielo-oscuro fixed inset-0 grid place-items-center text-papel" aria-busy="true">
      <div role="status" className="flex flex-col items-center gap-5 px-6 text-center">
        <PonchoAvatar pose="presentando" className="h-44 w-auto animate-bounce [animation-duration:1.6s]" />
        <div>
          <p className="text-2xl font-bold text-oro-claro">{t("cargando")}</p>
          <p className="mt-1 text-gris-claro">{t("cargandoDetalle")}</p>
        </div>
        <div className="h-1.5 w-56 overflow-hidden rounded-full bg-tinta-3">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-oro-vivo" />
        </div>
      </div>
    </main>
  );
}

export function ErrorMapa({ onReintentar }: { onReintentar: () => void }) {
  const t = useTranslations("Guia");
  return (
    <main className="cielo-oscuro fixed inset-0 grid place-items-center px-6 text-center text-papel">
      <div role="alert" className="flex max-w-md flex-col items-center gap-4">
        <PonchoAvatar pose="estudiando" className="h-36 w-auto" />
        <h1 className="text-2xl font-bold text-oro-claro">{t("errorTitulo")}</h1>
        <p className="text-gris-claro">{t("errorDetalle")}</p>
        <button type="button" onClick={onReintentar} className={btn.primario}>
          {t("reintentar")}
        </button>
      </div>
    </main>
  );
}
