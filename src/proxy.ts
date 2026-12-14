import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Next.js 16: "proxy" sustituye a "middleware". Aquí solo resuelve el idioma;
// la protección de /admin (sesión + MFA) se añade en el Sprint 4.
export default createMiddleware(routing);

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
