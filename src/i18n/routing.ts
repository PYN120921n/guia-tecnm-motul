import { defineRouting } from "next-intl/routing";

/** Español por defecto (sin prefijo en la URL); inglés en /en. Listo para añadir más (p. ej. "yua" maya). */
export const routing = defineRouting({
  locales: ["es", "en"],
  defaultLocale: "es",
  localePrefix: "as-needed",
});

export type Idioma = (typeof routing.locales)[number];
