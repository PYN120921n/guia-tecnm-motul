"use client";

import { useTranslations } from "next-intl";

/** Pista de controles al pie (ratón y teclado; en pantallas táctiles se muestra la versión para dedos). */
export function PistaInferior() {
  const t = useTranslations("Guia");
  return (
    <p className="pointer-events-none absolute bottom-3 left-1/2 z-20 hidden max-w-[90vw] -translate-x-1/2 rounded-full bg-tinta/85 px-4 py-1.5 text-center text-sm text-gris-claro shadow-md lg:block [@media(hover:none)]:hidden">
      {t("pista")}
    </p>
  );
}

export function PistaTactil() {
  const t = useTranslations("Guia");
  return (
    <p className="pointer-events-none absolute bottom-3 left-1/2 z-10 hidden max-w-[90vw] -translate-x-1/2 rounded-full bg-tinta/85 px-4 py-1.5 text-center text-sm text-gris-claro shadow-md [@media(hover:none)]:block md:[@media(hover:none)]:block">
      {t("pistaTactil")}
    </p>
  );
}
