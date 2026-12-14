import { tipoZona } from "@/modules/escena/zonas";
import { esZonaPlana } from "./edicion";
import type { Candidato } from "./croquis";
import type { Doc, Herramienta, Seleccion } from "./store";

type P = [number, number];

export interface Vista {
  x: number;
  y: number;
  k: number;
}

/** Trazo en curso de una herramienta (polígono, camino, medida, rectángulo). */
export interface Borrador {
  puntos: P[];
  cursor: P | null;
  rect: { a: P; b: P } | null;
  nodoPrevio: string | null;
}

export interface ParamsDibujo {
  doc: Doc;
  vista: Vista;
  ancho: number;
  alto: number;
  seleccion: Seleccion;
  herramienta: Herramienta;
  croquis: { img: HTMLImageElement; opacidad: number; visible: boolean } | null;
  borrador: Borrador;
  candidatos: readonly Candidato[];
  /** Unidades del mapa por píxel de la imagen analizada. */
  escalaAnalisis: number;
  rejilla: boolean;
  cursor: P | null;
  radioArbol: number;
}

const ORO = "#D6AE3A";
const TINTA = "#221E14";

function trazar(ctx: CanvasRenderingContext2D, pts: ReadonlyArray<readonly [number, number]>): void {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
}

/** Dibuja el plano 2D del editor: croquis, rejilla, caminos, zonas, edificios, árboles, nodos, selección y trazos en curso. */
export function dibujar(ctx: CanvasRenderingContext2D, p: ParamsDibujo): void {
  const { doc, vista: v } = p;
  const W = doc.campus.mapa_ancho;
  const H = doc.campus.mapa_alto;
  const px = 1 / v.k; // un píxel de pantalla en unidades del mapa

  ctx.clearRect(0, 0, p.ancho, p.alto);
  ctx.fillStyle = "#E4DDC6";
  ctx.fillRect(0, 0, p.ancho, p.alto);
  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.scale(v.k, v.k);

  ctx.fillStyle = "#F7F3E6";
  ctx.fillRect(0, 0, W, H);
  if (p.croquis?.visible) {
    ctx.globalAlpha = p.croquis.opacidad;
    ctx.drawImage(p.croquis.img, 0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  if (p.rejilla) {
    const paso = v.k >= 1.2 ? 10 : v.k >= 0.5 ? 50 : 100;
    ctx.strokeStyle = "rgba(110,84,16,0.14)";
    ctx.lineWidth = px;
    ctx.beginPath();
    for (let x = 0; x <= W; x += paso) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = 0; y <= H; y += paso) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = "#9C7814";
  ctx.lineWidth = 2 * px;
  ctx.strokeRect(0, 0, W, H);

  // caminos
  const porId = new Map(doc.grafo.nodos.map((n) => [n.id, n]));
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(160,150,120,0.75)";
  ctx.lineWidth = 9;
  ctx.beginPath();
  for (const e of doc.grafo.aristas) {
    const a = porId.get(e.a);
    const b = porId.get(e.b);
    if (a && b) {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
  }
  ctx.stroke();

  // zonas y edificios
  const orden = [...doc.edificios].sort((a, b) => Number(!esZonaPlana(a.alto)) - Number(!esZonaPlana(b.alto)));
  ctx.lineJoin = "round";
  for (const e of orden) {
    const zona = esZonaPlana(e.alto);
    trazar(ctx, e.poligono);
    ctx.fillStyle = e.color;
    ctx.globalAlpha = zona ? 0.78 : 0.92;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = zona ? "rgba(255,255,255,0.9)" : TINTA;
    ctx.lineWidth = (zona ? 1.4 : 1.8) * px;
    ctx.stroke();
  }

  // árboles
  ctx.fillStyle = "rgba(76,128,60,0.78)";
  for (const a of doc.arboles) {
    ctx.beginPath();
    ctx.arc(a.x, a.y, Math.max(a.r, 3 * px), 0, Math.PI * 2);
    ctx.fill();
  }

  // nodos y puertas
  for (const n of doc.grafo.nodos) {
    ctx.beginPath();
    ctx.arc(n.x, n.y, (n.tipo === "puerta" ? 4 : 3.2) * px, 0, Math.PI * 2);
    ctx.fillStyle = n.tipo === "puerta" ? "#7A3E12" : n.tipo === "entrada" ? ORO : "#6B6450";
    ctx.fill();
  }
  const entrada = doc.puntos_salida.find((q) => q.tipo === "entrada");
  const nodoEntrada = entrada ? porId.get(entrada.nodo_id) : undefined;
  if (nodoEntrada) {
    ctx.beginPath();
    ctx.arc(nodoEntrada.x, nodoEntrada.y, 9 * px, 0, Math.PI * 2);
    ctx.fillStyle = ORO;
    ctx.fill();
    ctx.lineWidth = 3 * px;
    ctx.strokeStyle = TINTA;
    ctx.stroke();
  }

  // nombres
  if (v.k > 0.28) {
    ctx.font = `700 ${12 * px}px Lato, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 3 * px;
    for (const e of doc.edificios) {
      const xs = e.poligono.map((q) => q[0]);
      const ys = e.poligono.map((q) => q[1]);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      ctx.strokeStyle = "rgba(250,246,234,0.95)";
      ctx.strokeText(e.nombre, cx, cy);
      ctx.fillStyle = TINTA;
      ctx.fillText(e.nombre, cx, cy);
    }
  }

  // candidatos de la detección automática
  if (p.candidatos.length > 0) {
    ctx.setLineDash([6 * px, 4 * px]);
    for (const c of p.candidatos) {
      trazar(ctx, c.poligono.map(([x, y]): P => [x * p.escalaAnalisis, y * p.escalaAnalisis]));
      ctx.fillStyle = "rgba(214,174,58,0.28)";
      ctx.fill();
      ctx.strokeStyle = "#8A6A12";
      ctx.lineWidth = 2 * px;
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // selección
  const sel = p.seleccion;
  if (sel.tipo === "edificio") {
    const e = doc.edificios.find((q) => q.codigo === sel.codigo);
    if (e) {
      trazar(ctx, e.poligono);
      ctx.strokeStyle = ORO;
      ctx.lineWidth = 3 * px;
      ctx.stroke();
      const n = e.poligono.length;
      for (let i = 0; i < n; i++) {
        const a = e.poligono[i]!;
        const b = e.poligono[(i + 1) % n]!;
        ctx.beginPath();
        ctx.arc((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 4 * px, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(214,174,58,0.85)";
        ctx.fill();
      }
      for (const a of e.poligono) {
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = TINTA;
        ctx.lineWidth = 1.6 * px;
        ctx.fillRect(a[0] - 4.5 * px, a[1] - 4.5 * px, 9 * px, 9 * px);
        ctx.strokeRect(a[0] - 4.5 * px, a[1] - 4.5 * px, 9 * px, 9 * px);
      }
      ctx.beginPath();
      ctx.arc(e.puerta_x, e.puerta_y, 5.5 * px, 0, Math.PI * 2);
      ctx.fillStyle = "#7A3E12";
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2 * px;
      ctx.stroke();
    }
  } else if (sel.tipo === "arbol") {
    const a = doc.arboles.find((q) => q.id === sel.id);
    if (a) {
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r + 3 * px, 0, Math.PI * 2);
      ctx.strokeStyle = ORO;
      ctx.lineWidth = 3 * px;
      ctx.stroke();
    }
  } else if (sel.tipo === "nodo") {
    const n = porId.get(sel.id);
    if (n) {
      ctx.beginPath();
      ctx.arc(n.x, n.y, 9 * px, 0, Math.PI * 2);
      ctx.strokeStyle = ORO;
      ctx.lineWidth = 3 * px;
      ctx.stroke();
    }
  }

  // trazos en curso
  const b = p.borrador;
  ctx.strokeStyle = "#8A6A12";
  ctx.fillStyle = "rgba(214,174,58,0.2)";
  ctx.lineWidth = 2 * px;
  if (p.herramienta === "poligono" && b.puntos.length > 0) {
    const pts = b.cursor ? [...b.puntos, b.cursor] : b.puntos;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    if (pts.length > 2) ctx.closePath();
    ctx.fill();
    ctx.stroke();
    b.puntos.forEach(([x, y], i) => {
      ctx.beginPath();
      ctx.arc(x, y, (i === 0 ? 6 : 4) * px, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? ORO : "#FFFFFF";
      ctx.fill();
      ctx.stroke();
    });
  }
  if (b.rect) {
    const x0 = Math.min(b.rect.a[0], b.rect.b[0]);
    const y0 = Math.min(b.rect.a[1], b.rect.b[1]);
    ctx.setLineDash([6 * px, 4 * px]);
    ctx.fillRect(x0, y0, Math.abs(b.rect.a[0] - b.rect.b[0]), Math.abs(b.rect.a[1] - b.rect.b[1]));
    ctx.strokeRect(x0, y0, Math.abs(b.rect.a[0] - b.rect.b[0]), Math.abs(b.rect.a[1] - b.rect.b[1]));
    ctx.setLineDash([]);
  }
  if (p.herramienta === "camino" && b.nodoPrevio && b.cursor) {
    const prev = porId.get(b.nodoPrevio);
    if (prev) {
      ctx.setLineDash([6 * px, 4 * px]);
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(b.cursor[0], b.cursor[1]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (p.herramienta === "medir" && b.puntos.length > 0) {
    const a = b.puntos[0]!;
    const c = b.puntos[1] ?? b.cursor;
    if (c) {
      ctx.strokeStyle = "#C0462F";
      ctx.lineWidth = 2.5 * px;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(c[0], c[1]);
      ctx.stroke();
      ctx.font = `700 ${13 * px}px Lato, system-ui, sans-serif`;
      ctx.fillStyle = "#C0462F";
      ctx.textAlign = "left";
      ctx.fillText(`${Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]))} u`, c[0] + 8 * px, c[1] - 8 * px);
    }
  }
  if ((p.herramienta === "arbol" || p.herramienta === "borrar_arboles") && p.cursor) {
    ctx.beginPath();
    ctx.arc(p.cursor[0], p.cursor[1], p.herramienta === "arbol" ? p.radioArbol : p.radioArbol * 1.6, 0, Math.PI * 2);
    ctx.strokeStyle = p.herramienta === "arbol" ? "#2F7D4E" : "#C0462F";
    ctx.lineWidth = 2 * px;
    ctx.stroke();
  }
  ctx.restore();
}

export { tipoZona };
