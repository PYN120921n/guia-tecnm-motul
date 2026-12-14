import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Acceso al administrador (solo servidor).
 *  · ADMIN_PASSWORD definida → inicio de sesión con contraseña y cookie firmada (HMAC) de 8 h.
 *  · Sin contraseña y en desarrollo → abierto (con aviso en pantalla).
 *  · Sin contraseña y en producción → deshabilitado: nunca queda abierto por descuido.
 */
export type ModoAdmin = "abierto" | "protegido" | "deshabilitado";

export const COOKIE_ADMIN = "guia3d_admin";
const DURACION_MS = 8 * 60 * 60 * 1000;

export function modoAdmin(): ModoAdmin {
  if (process.env.ADMIN_PASSWORD?.trim()) return "protegido";
  return process.env.NODE_ENV === "production" ? "deshabilitado" : "abierto";
}

const secreto = (): string =>
  process.env.ADMIN_SECRET?.trim() || createHash("sha256").update(`guia3d|${process.env.ADMIN_PASSWORD ?? ""}`).digest("hex");

const firma = (exp: number): string => createHmac("sha256", secreto()).update(String(exp)).digest("base64url");

export function crearToken(ahora = Date.now()): { valor: string; caduca: Date } {
  const exp = ahora + DURACION_MS;
  return { valor: `${exp}.${firma(exp)}`, caduca: new Date(exp) };
}

export function tokenValido(token: string | undefined, ahora = Date.now()): boolean {
  if (!token) return false;
  const [expTexto, f] = token.split(".");
  const exp = Number(expTexto);
  if (!f || !Number.isFinite(exp) || exp < ahora) return false;
  const esperado = Buffer.from(firma(exp));
  const recibido = Buffer.from(f);
  return esperado.length === recibido.length && timingSafeEqual(esperado, recibido);
}

/** Comparación en tiempo constante (se comparan resúmenes SHA-256 del mismo largo). */
export function contrasenaCorrecta(intento: string): boolean {
  const esperado = process.env.ADMIN_PASSWORD ?? "";
  if (!esperado) return false;
  const a = createHash("sha256").update(intento).digest();
  const b = createHash("sha256").update(esperado).digest();
  return timingSafeEqual(a, b);
}

export async function sesionValida(): Promise<boolean> {
  const modo = modoAdmin();
  if (modo === "abierto") return true;
  if (modo === "deshabilitado") return false;
  return tokenValido((await cookies()).get(COOKIE_ADMIN)?.value);
}

/** Límite de intentos de contraseña por IP: 8 cada 10 minutos (en memoria; suficiente para un solo servidor). */
const intentos = new Map<string, { n: number; desde: number }>();
export function limiteDeIntentos(ip: string, ahora = Date.now()): boolean {
  const v = intentos.get(ip);
  if (!v || ahora - v.desde > 10 * 60_000) {
    intentos.set(ip, { n: 1, desde: ahora });
    return true;
  }
  v.n += 1;
  return v.n <= 8;
}
