"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { IconoCerrar } from "./Iconos";

interface Props {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  children: ReactNode;
  /** Clase de ancho máximo (Tailwind). */
  ancho?: string;
}

/** Ventana modal accesible basada en <dialog>: trampa de foco, Esc y clic fuera nativos. */
export function Modal({ abierto, onCerrar, titulo, children, ancho = "w-[min(760px,calc(100vw-24px))]" }: Props) {
  const t = useTranslations("Modales");
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    else if (!abierto && d.open) d.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={idTitulo}
      onClose={onCerrar}
      onClick={(e) => {
        if (e.target === ref.current) onCerrar();
      }}
    >
      {abierto ? (
        <div className={`${ancho} flex max-h-[calc(100dvh-24px)] flex-col overflow-hidden rounded-3xl border-b-8 border-oro-vivo bg-tinta text-papel shadow-2xl`}>
          <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-5">
            <h2 id={idTitulo} className="text-2xl font-bold text-oro-claro">
              {titulo}
            </h2>
            <button type="button" onClick={onCerrar} aria-label={t("cerrar")} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-tinta-2 text-papel hover:bg-tinta-3">
              <IconoCerrar />
            </button>
          </header>
          <div className="scroll-fino overflow-y-auto px-6 pb-6">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}
