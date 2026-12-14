import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";
import es from "../messages/es.json";

type Mensajes = { [clave: string]: string | Mensajes };

/** Combina dos árboles de mensajes: lo que falta en `sobre` se toma de `base` (español). */
function combinar(base: Mensajes, sobre: Mensajes): Mensajes {
  const salida: Mensajes = { ...base };
  for (const [clave, valor] of Object.entries(sobre)) {
    const previo = salida[clave];
    salida[clave] = typeof valor === "object" && typeof previo === "object" ? combinar(previo, valor) : valor;
  }
  return salida;
}

export default getRequestConfig(async ({ requestLocale }) => {
  const pedido = await requestLocale;
  const locale = hasLocale(routing.locales, pedido) ? pedido : routing.defaultLocale;
  const propios = locale === "es" ? es : (await import(`../messages/${locale}.json`)).default;
  // El español es la base: cualquier texto sin traducir (p. ej. Administración) cae a español en vez de mostrar la clave.
  return { locale, messages: combinar(es as Mensajes, propios as Mensajes) };
});
