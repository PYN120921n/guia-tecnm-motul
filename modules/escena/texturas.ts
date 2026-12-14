import { CanvasTexture, ClampToEdgeWrapping, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, type Texture } from "three";
import { BASE_GROSOR, BASE_MARGEN, MAPA_H, MAPA_W } from "@/modules/config";
import type { Arbol, EdificioIdx } from "@/modules/datos";
import { planoEstacionamiento, rectOrientado } from "./estacionamiento";
import { aleatorioEn, crearPrng } from "./prng";
import { esZona, tipoZona } from "./zonas";

/**
 * Texturas procedurales (solo navegador): suelo, fachada, placa, letrero y sombra de la mesa.
 * Equivalen a Escena.crearSuelo / crearFachada / crearPlaca / crearSombra del original, generalizadas
 * para cualquier mapa (tamaño, zonas y caminos salen de los datos).
 */

type Ctx = CanvasRenderingContext2D;

function lienzo(w: number, h: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return { canvas, ctx: canvas.getContext("2d")! };
}

function textura(canvas: HTMLCanvasElement, repetir = false): Texture {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearFilter;
  t.generateMipmaps = false;
  if (repetir) {
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
    t.generateMipmaps = true;
    t.minFilter = LinearMipmapLinearFilter;
  }
  t.anisotropy = 8;
  return t;
}

/** Fachada de un piso: una crujía con ventana, marco y losa. Se repite en los muros. */
export function crearFachada(): Texture {
  const { canvas, ctx } = lienzo(128, 96);
  ctx.fillStyle = "#EAE6DB";
  ctx.fillRect(0, 0, 128, 96);
  ctx.fillStyle = "#6C7A86";
  ctx.fillRect(26, 16, 76, 56);
  const g = ctx.createLinearGradient(0, 19, 0, 69);
  g.addColorStop(0, "#A9CBDB");
  g.addColorStop(1, "#7FA3B8");
  ctx.fillStyle = g;
  ctx.fillRect(29, 19, 70, 50);
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath();
  ctx.moveTo(29, 19);
  ctx.lineTo(62, 19);
  ctx.lineTo(40, 69);
  ctx.lineTo(29, 69);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#6C7A86";
  ctx.fillRect(63, 19, 2, 50);
  ctx.fillStyle = "#CFC9BA";
  ctx.fillRect(0, 84, 128, 12);
  ctx.fillStyle = "rgba(0,0,0,0.08)";
  ctx.fillRect(0, 84, 128, 2);
  return textura(canvas, true);
}

/** Placa frontal de la mesa: carbón con filete dorado y texto marfil. */
export function crearPlaca(texto: string): Texture {
  const { canvas, ctx } = lienzo(1600, 120);
  ctx.fillStyle = "#2A251A";
  ctx.fillRect(0, 0, 1600, 120);
  ctx.fillStyle = "#C9A227";
  ctx.fillRect(0, 0, 1600, 8);
  ctx.fillStyle = "#FAF6EA";
  ctx.font = "700 46px Lato, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(texto, 800, 64);
  return textura(canvas);
}

/** Letrero del arco de la entrada («BIENVENIDO · ITS MOTUL»). */
export function crearLetrero(texto: string): Texture {
  const { canvas, ctx } = lienzo(768, 112);
  ctx.fillStyle = "#2A251A";
  ctx.fillRect(0, 0, 768, 112);
  ctx.fillStyle = "#C9A227";
  ctx.fillRect(0, 92, 768, 20);
  ctx.fillRect(0, 0, 768, 6);
  ctx.fillStyle = "#FAF6EA";
  ctx.font = "700 44px Lato, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(texto, 384, 50, 730);
  return textura(canvas);
}

/** Flechas doradas de la cinta de la ruta (se repite a lo largo y se desplaza para mostrar el sentido). */
export function crearFlechasRuta(): Texture {
  const { canvas, ctx } = lienzo(128, 64);
  ctx.fillStyle = "rgba(214,174,58,0.34)";
  ctx.fillRect(0, 6, 128, 52);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const [ancho, color] of [
    [15, "#6E5410"],
    [9, "#F0D78A"],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = ancho;
    ctx.beginPath();
    ctx.moveTo(46, 14);
    ctx.lineTo(80, 32);
    ctx.lineTo(46, 50);
    ctx.stroke();
  }
  const t = textura(canvas, true);
  t.wrapT = ClampToEdgeWrapping;
  t.generateMipmaps = false;
  t.minFilter = LinearFilter;
  return t;
}

/** Sombra difusa bajo la mesa. */
export function crearSombra(): Texture {
  const { canvas, ctx } = lienzo(256, 256);
  const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);
  g.addColorStop(0, "rgba(0,0,0,0.38)");
  g.addColorStop(0.6, "rgba(0,0,0,0.14)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return textura(canvas);
}

const trazarPoligono = (ctx: Ctx, pts: ReadonlyArray<readonly [number, number]>, s: number, dx = 0, dy = 0) => {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo((x + dx) * s, (y + dy) * s) : ctx.lineTo((x + dx) * s, (y + dy) * s)));
  ctx.closePath();
};

function pintarCancha(ctx: Ctx, b: EdificioIdx, s: number, baloncesto: boolean): void {
  const r = rectOrientado(b.poligono);
  ctx.save();
  ctx.translate(r.cx * s, r.cy * s);
  ctx.rotate(r.ang);
  const L = r.largo * s;
  const A = r.ancho * s;
  ctx.fillStyle = b.color;
  ctx.fillRect(-L / 2, -A / 2, L, A);
  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.lineWidth = 1.6 * s;
  ctx.strokeRect(-L / 2 + 3 * s, -A / 2 + 3 * s, L - 6 * s, A - 6 * s);
  ctx.beginPath();
  ctx.moveTo(0, -A / 2 + 3 * s);
  ctx.lineTo(0, A / 2 - 3 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(A, L) * 0.14, 0, Math.PI * 2);
  ctx.stroke();
  for (const sg of [-1, 1]) {
    const w = L * (baloncesto ? 0.2 : 0.16);
    const h = A * (baloncesto ? 0.36 : 0.5);
    ctx.strokeRect(sg < 0 ? -L / 2 + 3 * s : L / 2 - 3 * s - w, -h / 2, w, h);
  }
  ctx.restore();
}

function pintarEstacionamiento(ctx: Ctx, b: EdificioIdx, s: number): void {
  trazarPoligono(ctx, b.poligono, s);
  ctx.fillStyle = b.color;
  ctx.fill();
  ctx.strokeStyle = "rgba(240,240,235,0.85)";
  ctx.lineWidth = 1.3 * s;
  ctx.beginPath();
  for (const [x0, y0, x1, y1] of planoEstacionamiento(b.codigo, b.poligono).segs) {
    ctx.moveTo(x0 * s, y0 * s);
    ctx.lineTo(x1 * s, y1 * s);
  }
  ctx.stroke();
}

function pintarPlaza(ctx: Ctx, b: EdificioIdx, s: number): void {
  trazarPoligono(ctx, b.poligono, s);
  ctx.fillStyle = b.color;
  ctx.fill();
  ctx.save();
  trazarPoligono(ctx, b.poligono, s);
  ctx.clip();
  ctx.strokeStyle = "rgba(90,80,55,0.16)";
  ctx.lineWidth = 0.8 * s;
  const xs = b.poligono.map((p) => p[0]);
  const ys = b.poligono.map((p) => p[1]);
  const paso = 14;
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += paso) {
    ctx.beginPath();
    ctx.moveTo(x * s, Math.min(...ys) * s);
    ctx.lineTo(x * s, Math.max(...ys) * s);
    ctx.stroke();
  }
  for (let y = Math.min(...ys); y <= Math.max(...ys); y += paso) {
    ctx.beginPath();
    ctx.moveTo(Math.min(...xs) * s, y * s);
    ctx.lineTo(Math.max(...xs) * s, y * s);
    ctx.stroke();
  }
  ctx.restore();
}

function pintarJardin(ctx: Ctx, b: EdificioIdx, s: number): void {
  trazarPoligono(ctx, b.poligono, s);
  ctx.fillStyle = b.color;
  ctx.fill();
  const rnd = crearPrng(7 + b.codigo.length * 13);
  const xs = b.poligono.map((p) => p[0]);
  const ys = b.poligono.map((p) => p[1]);
  ctx.save();
  trazarPoligono(ctx, b.poligono, s);
  ctx.clip();
  for (let i = 0; i < 90; i++) {
    const x = aleatorioEn(rnd, Math.min(...xs), Math.max(...xs));
    const y = aleatorioEn(rnd, Math.min(...ys), Math.max(...ys));
    ctx.fillStyle = rnd() < 0.5 ? "rgba(60,110,60,0.28)" : "rgba(170,205,120,0.3)";
    ctx.beginPath();
    ctx.arc(x * s, y * s, aleatorioEn(rnd, 2, 6) * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export interface OpcionesSuelo {
  edificios: readonly EdificioIdx[];
  arboles: readonly Arbol[];
  /** URL de una capa de caminos (WebP con transparencia, 2× el mapa). Opcional. */
  caminosUrl?: string | null;
  /** Dimensiones del mapa en unidades (por defecto, las del croquis original). */
  ancho?: number;
  alto?: number;
  /** Segmentos [x0, y0, x1, y1] de los caminos que se dibujan desde el grafo. */
  caminos?: ReadonlyArray<readonly [number, number, number, number]>;
}

/** Factor de resolución del suelo: 2× el mapa, sin pasar de 3200 px de lado. */
export const escalaSuelo = (ancho: number, alto: number): number => Math.min(2, 3200 / Math.max(ancho, alto, 1));

/**
 * Suelo de la maqueta: pasto con manchas, caminos, zonas (estacionamientos, canchas, plazas, jardines)
 * y sombras horneadas de edificios y árboles.
 */
export async function crearSuelo(op: OpcionesSuelo): Promise<Texture> {
  const W = op.ancho ?? MAPA_W;
  const H = op.alto ?? MAPA_H;
  const S = escalaSuelo(W, H);
  const { canvas, ctx } = lienzo(W * S, H * S);
  const rnd = crearPrng(7);
  const factorArea = (W * H) / (MAPA_W * MAPA_H);

  ctx.fillStyle = "#7EA864";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < Math.round(4200 * factorArea); i++) {
    const x = rnd() * canvas.width;
    const y = rnd() * canvas.height;
    const r = aleatorioEn(rnd, 10, 46) * (S / 2);
    ctx.fillStyle = rnd() < 0.5 ? "rgba(96,146,78,0.10)" : "rgba(158,196,116,0.09)";
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * aleatorioEn(rnd, 0.55, 1), rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = 1.4 * (S / 2);
  for (let i = 0; i < Math.round(16000 * factorArea); i++) {
    const x = rnd() * canvas.width;
    const y = rnd() * canvas.height;
    ctx.strokeStyle = rnd() < 0.5 ? "rgba(88,138,72,0.35)" : "rgba(160,198,118,0.35)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + aleatorioEn(rnd, -3, 3), y - aleatorioEn(rnd, 2, 6));
    ctx.stroke();
  }

  // Caminos: capa ya dibujada (tint(212) del original ≈ oscurecer 17 %) y/o aristas del grafo.
  if (op.caminosUrl) {
    try {
      const img = new Image();
      img.src = op.caminosUrl;
      await img.decode();
      ctx.save();
      if ("filter" in ctx) ctx.filter = "brightness(0.83)";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.restore();
    } catch {
      // Sin la capa de caminos el suelo sigue siendo utilizable.
    }
  }
  if (op.caminos && op.caminos.length > 0) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const [ancho, color] of [
      [14.5, "#B9B39F"],
      [11.5, "#DAD6C5"],
    ] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = ancho * S;
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of op.caminos) {
        ctx.moveTo(x0 * S, y0 * S);
        ctx.lineTo(x1 * S, y1 * S);
      }
      ctx.stroke();
    }
  }

  // Sombras horneadas (luz desde el suroeste: la sombra cae al este-norte).
  const sombra = lienzo(canvas.width, canvas.height);
  sombra.ctx.fillStyle = "rgba(20,30,40,0.30)";
  for (const b of op.edificios) {
    if (esZona(b)) continue;
    const k = b.alto * 0.56;
    for (let i = 0; i <= 6; i++) {
      trazarPoligono(sombra.ctx, b.poligono, S, k * (i / 6), -k * 0.78 * (i / 6));
      sombra.ctx.fill();
    }
  }
  sombra.ctx.fillStyle = "rgba(20,40,20,0.26)";
  for (const t of op.arboles) {
    sombra.ctx.beginPath();
    sombra.ctx.ellipse((t.x + t.r * 0.28) * S, (t.y - t.r * 0.2) * S, t.r * 0.95 * S, t.r * 0.7 * S, 0, 0, Math.PI * 2);
    sombra.ctx.fill();
  }

  for (const b of op.edificios) {
    if (!esZona(b) || b.poligono.length < 3) continue;
    switch (tipoZona(b)) {
      case "estacionamiento":
        pintarEstacionamiento(ctx, b, S);
        break;
      case "basquet":
        pintarCancha(ctx, b, S, true);
        break;
      case "futbol":
        pintarCancha(ctx, b, S, false);
        break;
      case "plaza":
        pintarPlaza(ctx, b, S);
        break;
      case "jardin":
        pintarJardin(ctx, b, S);
        break;
      default:
        trazarPoligono(ctx, b.poligono, S);
        ctx.fillStyle = b.color;
        ctx.fill();
    }
  }

  ctx.save();
  if ("filter" in ctx) ctx.filter = "blur(2.2px)";
  ctx.drawImage(sombra.canvas, 0, 0);
  ctx.restore();

  return textura(canvas);
}

/** Suelo hecho con el croquis subido (vista previa del administrador). */
export async function crearSueloDesdeImagen(url: string, ancho: number, alto: number): Promise<Texture> {
  const S = escalaSuelo(ancho, alto);
  const { canvas, ctx } = lienzo(ancho * S, alto * S);
  ctx.fillStyle = "#FAF6EA";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const img = new Image();
  img.src = url;
  await img.decode();
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return textura(canvas);
}

export const MARGEN_MESA = BASE_MARGEN;
export const GROSOR_MESA = BASE_GROSOR;
