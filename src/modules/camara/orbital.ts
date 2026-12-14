import {
  CAMARA_DIST_MAX,
  CAMARA_DIST_MIN,
  CAMARA_PITCH_MAX_GRADOS,
  CAMARA_PITCH_MIN_GRADOS,
} from "@/modules/config";

/**
 * Cámara orbital suavizada (Camara.pde). Matemática pura en el sistema del mapa:
 * x = este, y = sur, z = arriba. Con yaw = 0 la cámara está al sur del objetivo mirando al norte.
 */

export interface EstadoCamara {
  // estado suavizado (lo que se ve)
  objX: number;
  objY: number;
  objZ: number;
  yaw: number;
  pitch: number;
  dist: number;
  // meta (hacia donde se mueve)
  metaX: number;
  metaY: number;
  metaZ: number;
  metaYaw: number;
  metaPitch: number;
  metaDist: number;
  /** Giro automático (portada y modo atracción). */
  auto: boolean;
}

export interface DimMapa {
  ancho: number;
  alto: number;
}

const rad = (g: number) => (g * Math.PI) / 180;
export const PITCH_MIN = rad(CAMARA_PITCH_MIN_GRADOS);
export const PITCH_MAX = rad(CAMARA_PITCH_MAX_GRADOS);
/** Margen fuera del mapa hasta donde se puede desplazar el objetivo. */
export const MARGEN_PAN = 120;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const limitaDist = (d: number) => clamp(d, CAMARA_DIST_MIN, CAMARA_DIST_MAX);

/** En pantallas más estrechas que 1.7:1 se aleja la cámara para que quepa el mapa. */
export function factorAspecto(aspecto: number): number {
  return aspecto < 1.7 ? 1.7 / Math.max(aspecto, 0.05) : 1;
}

export function crearCamara(dim: DimMapa, aspecto: number): EstadoCamara {
  const c: EstadoCamara = {
    objX: 0, objY: 0, objZ: 0, yaw: 0, pitch: rad(50), dist: 1750,
    metaX: 0, metaY: 0, metaZ: 0, metaYaw: 0, metaPitch: rad(50), metaDist: 1750, auto: false,
  };
  vistaGeneral(c, dim, aspecto);
  saltarAMeta(c);
  return c;
}

/** Coloca la cámara en la meta sin animar. */
export function saltarAMeta(c: EstadoCamara): void {
  c.objX = c.metaX; c.objY = c.metaY; c.objZ = c.metaZ;
  c.yaw = c.metaYaw; c.pitch = c.metaPitch; c.dist = c.metaDist;
}

export function volar(c: EstadoCamara, x: number, y: number, z: number, dist: number, yaw: number, pitch: number): void {
  c.metaX = x; c.metaY = y; c.metaZ = z;
  c.metaDist = limitaDist(dist);
  c.metaYaw = yaw;
  c.metaPitch = clamp(pitch, PITCH_MIN, PITCH_MAX);
}

export function vistaGeneral(c: EstadoCamara, dim: DimMapa, aspecto: number): void {
  volar(c, dim.ancho * 0.5, dim.alto * 0.5, 0, 1750 * factorAspecto(aspecto), rad(-8), rad(50));
  c.auto = false;
}
export function vistaAerea(c: EstadoCamara, dim: DimMapa, aspecto: number): void {
  volar(c, dim.ancho * 0.5, dim.alto * 0.5, 0, 1500 * factorAspecto(aspecto), 0, rad(87));
  c.auto = false;
}
export function vistaPerfil(c: EstadoCamara, dim: DimMapa, aspecto: number): void {
  volar(c, dim.ancho * 0.5, dim.alto * 0.58, 0, 1250 * factorAspecto(aspecto), rad(-18), rad(17));
  c.auto = false;
}

/** Avanza el suavizado exponencial (k = 1 − e^(−6.5·dt)). */
export function actualizar(c: EstadoCamara, dt: number): void {
  const k = 1 - Math.exp(-dt * 6.5);
  if (c.auto) {
    c.metaYaw += dt * 0.07;
    c.yaw += dt * 0.07;
  }
  c.objX += (c.metaX - c.objX) * k;
  c.objY += (c.metaY - c.objY) * k;
  c.objZ += (c.metaZ - c.objZ) * k;
  let dy = c.metaYaw - c.yaw;
  while (dy > Math.PI) dy -= 2 * Math.PI;
  while (dy < -Math.PI) dy += 2 * Math.PI;
  c.yaw += dy * k;
  c.pitch += (c.metaPitch - c.pitch) * k;
  c.dist += (c.metaDist - c.dist) * k;
}

/** Posición del ojo (sistema del mapa). */
export function posicionOjo(c: EstadoCamara): { x: number; y: number; z: number } {
  const cp = Math.cos(c.pitch);
  return {
    x: c.objX + c.dist * Math.sin(c.yaw) * cp,
    y: c.objY + c.dist * Math.cos(c.yaw) * cp,
    z: c.objZ + c.dist * Math.sin(c.pitch),
  };
}

export const planoCercano = (dist: number): number => Math.max(3, dist * 0.02);
export const PLANO_LEJANO = 9000;

/** Arrastre con el botón izquierdo: gira (dx, dy ya normalizados por la altura de pantalla). */
export function rotar(c: EstadoCamara, dx: number, dy: number): void {
  c.metaYaw -= dx * 0.0062;
  c.yaw -= dx * 0.0062;
  c.metaPitch = clamp(c.metaPitch + dy * 0.0058, PITCH_MIN, PITCH_MAX);
  c.pitch = clamp(c.pitch + dy * 0.0058, PITCH_MIN, PITCH_MAX);
}

/** Arrastre con botón derecho/central o Shift: desplaza el objetivo por el suelo. */
export function mover(c: EstadoCamara, dx: number, dy: number, dim: DimMapa): void {
  const k = c.dist * 0.00135;
  const rx = Math.cos(c.yaw);
  const ry = -Math.sin(c.yaw);
  const fx = -Math.sin(c.yaw);
  const fy = -Math.cos(c.yaw);
  const mx = (-rx * dx + fx * dy * 1.3) * k;
  const my = (-ry * dx + fy * dy * 1.3) * k;
  const lim = (v: number, max: number) => clamp(v, -MARGEN_PAN, max + MARGEN_PAN);
  c.metaX = lim(c.metaX + mx, dim.ancho); c.metaY = lim(c.metaY + my, dim.alto);
  c.objX = lim(c.objX + mx, dim.ancho); c.objY = lim(c.objY + my, dim.alto);
}

/** Rueda: cuenta > 0 aleja, < 0 acerca. */
export function zoom(c: EstadoCamara, cuenta: number): void {
  c.metaDist = limitaDist(c.metaDist * Math.exp(cuenta * 0.11));
  c.auto = false;
}

/** Zoom por pellizco: factor > 1 acerca. */
export function zoomPellizco(c: EstadoCamara, factor: number): void {
  if (factor <= 0 || !Number.isFinite(factor)) return;
  c.metaDist = limitaDist(c.metaDist / factor);
  c.auto = false;
}

/** Teclado: WASD/flechas desplazan, Q/E giran, +/- acercan (se llama cada cuadro). */
export function teclas(c: EstadoCamara, dt: number, abajo: ReadonlySet<string>, dim: DimMapa): boolean {
  const v = c.dist * 0.9 * dt;
  const rx = Math.cos(c.yaw);
  const ry = -Math.sin(c.yaw);
  const fx = -Math.sin(c.yaw);
  const fy = -Math.cos(c.yaw);
  let mx = 0;
  let my = 0;
  const t = (...k: string[]) => k.some((x) => abajo.has(x));
  if (t("w", "arrowup")) { mx += fx; my += fy; }
  if (t("s", "arrowdown")) { mx -= fx; my -= fy; }
  if (t("a", "arrowleft")) { mx -= rx; my -= ry; }
  if (t("d", "arrowright")) { mx += rx; my += ry; }
  let activo = false;
  if (mx !== 0 || my !== 0) {
    c.metaX = clamp(c.metaX + mx * v, -MARGEN_PAN, dim.ancho + MARGEN_PAN);
    c.metaY = clamp(c.metaY + my * v, -MARGEN_PAN, dim.alto + MARGEN_PAN);
    activo = true;
  }
  if (t("q")) { c.metaYaw += 1.4 * dt; activo = true; }
  if (t("e")) { c.metaYaw -= 1.4 * dt; activo = true; }
  if (t("+", "=")) { c.metaDist = limitaDist(c.metaDist * Math.exp(-1.4 * dt)); activo = true; }
  if (t("-", "_")) { c.metaDist = limitaDist(c.metaDist * Math.exp(1.4 * dt)); activo = true; }
  if (activo) c.auto = false;
  return activo;
}

/** Vuela dejando libre el panel: con panel abierto el objetivo se corre a la derecha de la pantalla. */
export function volarPanel(
  c: EstadoCamara, x: number, y: number, z: number, dist: number, yaw: number, pitch: number, conPanel: boolean,
  /** Panel en la parte inferior (celular): el objetivo se corre hacia la cámara para verse arriba. */
  vertical = false,
): void {
  if (!conPanel) return volar(c, x, y, z, dist, yaw, pitch);
  if (vertical) {
    const off = dist * 0.14;
    return volar(c, x + Math.sin(yaw) * off, y + Math.cos(yaw) * off, z, dist, yaw, pitch);
  }
  const off = dist * 0.17;
  volar(c, x + Math.cos(yaw) * off, y - Math.sin(yaw) * off, z, dist, yaw, pitch);
}

export function enfocarCaja(
  c: EstadoCamara, x0: number, y0: number, x1: number, y1: number, zAlto: number, aspecto: number, conPanel: boolean,
  vertical = false,
): void {
  const w = x1 - x0;
  const h = y1 - y0;
  const d = (Math.max(w, h) * 1.55 + 160) * factorAspecto(aspecto);
  volarPanel(c, (x0 + x1) * 0.5, (y0 + y1) * 0.5, zAlto * 0.35, d, c.yaw, rad(52), conPanel, vertical);
}
