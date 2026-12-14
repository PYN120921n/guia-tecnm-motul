import { douglasPeuckerCerrado, envolventeConvexa, limpiarVertices, rectanguloMinimo, type Pt } from "@/modules/datos";

/**
 * Trazado desde el croquis subido: varita mágica (un clic sobre un edificio) y detección automática de edificios
 * y árboles. Trabaja sobre píxeles (RGBA) ya reducidos a ≤ ~1000 px de lado; las coordenadas devueltas son de
 * esa imagen y quien llama las pasa a unidades del mapa. Lógica pura (sin DOM) para poder repetirla y revisarla.
 */
export interface ImagenPix {
  ancho: number;
  alto: number;
  /** RGBA, 4 bytes por píxel (como ImageData). */
  datos: Uint8ClampedArray;
}

type P = [number, number];

export interface FormaTrazada {
  /** Vértices en píxeles de la imagen. */
  poligono: P[];
  /** ¿Se ajustó a un rectángulo? */
  rectangular: boolean;
  /** Píxeles de la región (con huecos rellenos). */
  area: number;
}

export interface Candidato extends FormaTrazada {
  id: number;
}

export interface ArbolDetectado {
  x: number;
  y: number;
  r: number;
}

const luminanciaDe = (d: Uint8ClampedArray, i: number): number => 0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!;

/** Región conectada (4 vecinos) de color parecido al del punto: la «varita mágica». null si es muy pequeña o enorme. */
export function regionPorColor(img: ImagenPix, sx: number, sy: number, tolerancia: number): Uint8Array | null {
  const { ancho: w, alto: h, datos: d } = img;
  const x0 = Math.min(w - 1, Math.max(0, Math.round(sx)));
  const y0 = Math.min(h - 1, Math.max(0, Math.round(sy)));
  // Color de la semilla: promedio de 3×3 para no depender de un píxel con ruido.
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let n = 0;
  for (let y = Math.max(0, y0 - 1); y <= Math.min(h - 1, y0 + 1); y++) {
    for (let x = Math.max(0, x0 - 1); x <= Math.min(w - 1, x0 + 1); x++) {
      const i = (y * w + x) * 4;
      sr += d[i]!;
      sg += d[i + 1]!;
      sb += d[i + 2]!;
      n++;
    }
  }
  sr /= n;
  sg /= n;
  sb /= n;
  const umbral2 = (Math.max(4, tolerancia) * 4.41) ** 2;
  const mascara = new Uint8Array(w * h);
  const pila = new Int32Array(w * h);
  let tope = 0;
  const probar = (x: number, y: number) => {
    const p = y * w + x;
    if (mascara[p]) return;
    const i = p * 4;
    const dr = d[i]! - sr;
    const dg = d[i + 1]! - sg;
    const db = d[i + 2]! - sb;
    if (dr * dr + dg * dg + db * db <= umbral2) {
      mascara[p] = 1;
      pila[tope++] = p;
    }
  };
  probar(x0, y0);
  let area = 0;
  while (tope > 0) {
    const p = pila[--tope]!;
    area++;
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) probar(x - 1, y);
    if (x < w - 1) probar(x + 1, y);
    if (y > 0) probar(x, y - 1);
    if (y < h - 1) probar(x, y + 1);
  }
  if (area < 12 || area > w * h * 0.6) return null;
  return mascara;
}

/** Rellena los huecos de la máscara (texto y detalles dentro de un edificio): todo lo que no se alcanza desde el borde. */
export function rellenarHuecos(mascara: Uint8Array, w: number, h: number): number {
  const fuera = new Uint8Array(w * h);
  const pila = new Int32Array(w * h);
  let tope = 0;
  const probar = (x: number, y: number) => {
    const p = y * w + x;
    if (mascara[p] || fuera[p]) return;
    fuera[p] = 1;
    pila[tope++] = p;
  };
  for (let x = 0; x < w; x++) {
    probar(x, 0);
    probar(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    probar(0, y);
    probar(w - 1, y);
  }
  while (tope > 0) {
    const p = pila[--tope]!;
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) probar(x - 1, y);
    if (x < w - 1) probar(x + 1, y);
    if (y > 0) probar(x, y - 1);
    if (y < h - 1) probar(x, y + 1);
  }
  let area = 0;
  for (let p = 0; p < w * h; p++) {
    if (!mascara[p] && !fuera[p]) mascara[p] = 1;
    if (mascara[p]) area++;
  }
  return area;
}

/**
 * Contorno exterior de la región (esquinas de píxel, sentido horario en pantalla). Se camina por los bordes
 * entre píxeles dentro y fuera, girando a la derecha en los cruces para no mezclar regiones que solo se tocan en diagonal.
 */
export function contornoExterior(mascara: Uint8Array, w: number, h: number): P[] {
  const W1 = w + 1;
  const dentro = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mascara[y * w + x] === 1;
  const v = (x: number, y: number) => y * W1 + x;
  const salientes = new Map<number, number[]>();
  const agregar = (a: number, b: number) => {
    const l = salientes.get(a);
    if (l) l.push(b);
    else salientes.set(a, [b]);
  };
  let ix = -1;
  let iy = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (mascara[y * w + x] !== 1) continue;
      if (ix < 0) {
        ix = x;
        iy = y;
      }
      if (!dentro(x, y - 1)) agregar(v(x, y), v(x + 1, y));
      if (!dentro(x + 1, y)) agregar(v(x + 1, y), v(x + 1, y + 1));
      if (!dentro(x, y + 1)) agregar(v(x + 1, y + 1), v(x, y + 1));
      if (!dentro(x - 1, y)) agregar(v(x, y + 1), v(x, y));
    }
  }
  if (ix < 0) return [];
  const aXY = (id: number): P => [id % W1, Math.floor(id / W1)];
  // Arista inicial: el borde superior del primer píxel (siempre pertenece al contorno exterior).
  const inicio = v(ix, iy);
  let previo = inicio;
  let actual = v(ix + 1, iy);
  const salida: P[] = [aXY(inicio)];
  let guarda = 0;
  const maxPasos = 4 * (w + 1) * (h + 1);
  while (actual !== inicio && guarda++ < maxPasos) {
    salida.push(aXY(actual));
    const opciones = salientes.get(actual);
    if (!opciones || opciones.length === 0) break;
    let siguiente = opciones[0]!;
    if (opciones.length > 1) {
      const [px, py] = aXY(previo);
      const [cx, cy] = aXY(actual);
      const ax = cx - px;
      const ay = cy - py;
      let mejor = -Infinity;
      for (const o of opciones) {
        const [ox, oy] = aXY(o);
        const giro = ax * (oy - cy) - ay * (ox - cx); // > 0: giro a la derecha en pantalla
        if (giro > mejor) {
          mejor = giro;
          siguiente = o;
        }
      }
    }
    previo = actual;
    actual = siguiente;
  }
  return salida;
}

/** Convierte una máscara en un polígono limpio: rectángulo si la forma lo es, si no el contorno simplificado. */
export function formaDesdeMascara(mascara: Uint8Array, w: number, h: number): FormaTrazada | null {
  const area = rellenarHuecos(mascara, w, h);
  if (area < 12) return null;
  const contorno = contornoExterior(mascara, w, h);
  if (contorno.length < 4) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of contorno) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const diag = Math.hypot(maxX - minX, maxY - minY);

  const casco = envolventeConvexa(contorno);
  const rect = rectanguloMinimo(casco);
  if (rect && area / Math.max(1, rect.largo * rect.ancho) >= 0.9) {
    const casiEje = Math.abs(rect.ang) < 0.05 || Math.abs(Math.abs(rect.ang) - Math.PI / 2) < 0.05;
    const poligono: P[] = casiEje
      ? [
          [minX, minY],
          [maxX, minY],
          [maxX, maxY],
          [minX, maxY],
        ]
      : rect.esquinas.map(([x, y]): P => [x, y]);
    return { poligono, rectangular: true, area };
  }
  let simple: P[] = douglasPeuckerCerrado(contorno, Math.max(1.2, diag * 0.012)).map(([x, y]): P => [x, y]);
  simple = limpiarVertices(simple, 6, 1.5);
  if (simple.length < 3) {
    return rect ? { poligono: rect.esquinas.map(([x, y]): P => [x, y]), rectangular: true, area } : null;
  }
  return { poligono: simple, rectangular: false, area };
}

/** Un clic sobre un edificio del croquis → su forma. */
export function trazarConVarita(img: ImagenPix, x: number, y: number, tolerancia: number): FormaTrazada | null {
  const mascara = regionPorColor(img, x, y, tolerancia);
  return mascara ? formaDesdeMascara(mascara, img.ancho, img.alto) : null;
}

// ── detección automática ────────────────────────────────────────────────────────────────────────

export interface OpcionesDeteccion {
  /** «lineas»: contornos oscuros sobre fondo claro; «color»: bloques de color sobre un fondo liso. */
  modo: "lineas" | "color";
  /** 0–100: qué tan permisivo es el umbral. */
  sensibilidad: number;
  /** Fracción mínima del área de la imagen para considerar un edificio (por defecto 0.0006). */
  areaMinima?: number;
}

function dilatar(mascara: Uint8Array, w: number, h: number, veces: number): Uint8Array {
  let a = mascara;
  for (let k = 0; k < veces; k++) {
    const b = new Uint8Array(a);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        if (a[p]) continue;
        if ((x > 0 && a[p - 1]) || (x < w - 1 && a[p + 1]) || (y > 0 && a[p - w]) || (y < h - 1 && a[p + w])) b[p] = 1;
      }
    }
    a = b;
  }
  return a;
}

interface Componente {
  indices: Int32Array;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  toca: boolean;
}

/** Recorre las componentes conexas (4 vecinos) de `marca` y llama a `alVer` con cada una. */
function paraCadaComponente(marca: Uint8Array, w: number, h: number, alVer: (c: Componente) => void): void {
  const visto = new Uint8Array(w * h);
  const pila = new Int32Array(w * h);
  const lista = new Int32Array(w * h);
  for (let s = 0; s < w * h; s++) {
    if (!marca[s] || visto[s]) continue;
    let tope = 0;
    let n = 0;
    let minX = w;
    let minY = h;
    let maxX = 0;
    let maxY = 0;
    let toca = false;
    visto[s] = 1;
    pila[tope++] = s;
    while (tope > 0) {
      const p = pila[--tope]!;
      lista[n++] = p;
      const x = p % w;
      const y = (p - x) / w;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) toca = true;
      if (x > 0 && marca[p - 1] && !visto[p - 1]) {
        visto[p - 1] = 1;
        pila[tope++] = p - 1;
      }
      if (x < w - 1 && marca[p + 1] && !visto[p + 1]) {
        visto[p + 1] = 1;
        pila[tope++] = p + 1;
      }
      if (y > 0 && marca[p - w] && !visto[p - w]) {
        visto[p - w] = 1;
        pila[tope++] = p - w;
      }
      if (y < h - 1 && marca[p + w] && !visto[p + w]) {
        visto[p + w] = 1;
        pila[tope++] = p + w;
      }
    }
    alVer({ indices: lista.subarray(0, n), minX, minY, maxX, maxY, toca });
  }
}

/** Color de fondo: el más frecuente (cuantizado a 4 bits por canal). */
function colorDeFondo(img: ImagenPix): [number, number, number] {
  const cuenta = new Map<number, number>();
  const d = img.datos;
  for (let i = 0; i < d.length; i += 4 * 3) {
    const k = ((d[i]! >> 4) << 8) | ((d[i + 1]! >> 4) << 4) | (d[i + 2]! >> 4);
    cuenta.set(k, (cuenta.get(k) ?? 0) + 1);
  }
  let mejor = 0;
  let nm = -1;
  for (const [k, n] of cuenta) {
    if (n > nm) {
      nm = n;
      mejor = k;
    }
  }
  return [((mejor >> 8) & 15) * 16 + 8, ((mejor >> 4) & 15) * 16 + 8, (mejor & 15) * 16 + 8];
}

/** Busca los edificios del croquis y devuelve su forma (de mayor a menor). Máximo 150. */
export function detectarEdificios(img: ImagenPix, opciones: OpcionesDeteccion): Candidato[] {
  const { ancho: w, alto: h, datos: d } = img;
  const total = w * h;
  const sens = Math.min(100, Math.max(0, opciones.sensibilidad));
  const minArea = Math.max(24, total * (opciones.areaMinima ?? 0.0006));
  const maxArea = total * 0.3;

  const marca: Uint8Array = new Uint8Array(total);
  if (opciones.modo === "lineas") {
    const umbral = 110 + sens * 1.2;
    const oscuro = new Uint8Array(total);
    for (let p = 0; p < total; p++) oscuro[p] = luminanciaDe(d, p * 4) < umbral ? 1 : 0;
    const cerrado = dilatar(oscuro, w, h, sens > 60 ? 2 : 1);
    for (let p = 0; p < total; p++) marca[p] = cerrado[p] ? 0 : 1;
  } else {
    const [fr, fg, fb] = colorDeFondo(img);
    const umbral2 = (Math.max(10, 90 - sens * 0.7) * 4.41) ** 2 / 4;
    for (let p = 0; p < total; p++) {
      const i = p * 4;
      const dr = d[i]! - fr;
      const dg = d[i + 1]! - fg;
      const db = d[i + 2]! - fb;
      const verde = d[i + 1]! > d[i]! + 18 && d[i + 1]! > d[i + 2]! + 10;
      marca[p] = dr * dr + dg * dg + db * db > umbral2 && !verde ? 1 : 0;
    }
  }

  const candidatos: Candidato[] = [];
  paraCadaComponente(marca, w, h, (c) => {
    const n = c.indices.length;
    if (n < minArea || n > maxArea) return;
    if (opciones.modo === "lineas" && c.toca) return; // el fondo exterior toca el borde de la imagen
    const bw = c.maxX - c.minX + 1;
    const bh = c.maxY - c.minY + 1;
    if (Math.min(bw, bh) < 5 || Math.max(bw, bh) / Math.min(bw, bh) > 12 || n / (bw * bh) < 0.3) return;
    // Submáscara con 1 px de margen para poder trazar el contorno.
    const sw = bw + 2;
    const sh = bh + 2;
    const sub = new Uint8Array(sw * sh);
    for (let k = 0; k < n; k++) {
      const p = c.indices[k]!;
      const x = p % w;
      const y = (p - x) / w;
      sub[(y - c.minY + 1) * sw + (x - c.minX + 1)] = 1;
    }
    const forma = formaDesdeMascara(sub, sw, sh);
    if (!forma) return;
    const poligono = forma.poligono.map(([x, y]): P => [x + c.minX - 1, y + c.minY - 1]);
    candidatos.push({ ...forma, poligono, id: candidatos.length });
  });
  candidatos.sort((a, b) => b.area - a.area);
  return candidatos.slice(0, 150).map((c, id) => ({ ...c, id }));
}

/** Árboles = manchas verdes. Las manchas grandes (copas pegadas) se reparten en una malla hexagonal. */
export function detectarArboles(img: ImagenPix, sensibilidad: number): ArbolDetectado[] {
  const { ancho: w, alto: h, datos: d } = img;
  const dif = 30 - Math.min(100, Math.max(0, sensibilidad)) * 0.25;
  const verde = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    const r = d[i]!;
    const g = d[i + 1]!;
    const b = d[i + 2]!;
    verde[p] = g > 70 && g > r + dif && g > b + dif * 0.5 ? 1 : 0;
  }
  const pequenos: ArbolDetectado[] = [];
  const grandes: Componente[] = [];
  const limite = Math.max(260, w * h * 0.0016);
  paraCadaComponente(verde, w, h, (c) => {
    const n = c.indices.length;
    if (n < 8) return;
    const bw = c.maxX - c.minX + 1;
    const bh = c.maxY - c.minY + 1;
    if (n <= limite && Math.max(bw, bh) / Math.min(bw, bh) <= 2.2) {
      let sx = 0;
      let sy = 0;
      for (let k = 0; k < n; k++) {
        const p = c.indices[k]!;
        sx += p % w;
        sy += Math.floor(p / w);
      }
      pequenos.push({ x: sx / n, y: sy / n, r: Math.sqrt(n / Math.PI) });
    } else {
      grandes.push({ ...c, indices: c.indices.slice() });
    }
  });
  const radios = pequenos.map((a) => a.r).sort((a, b) => a - b);
  const r0 = Math.min(14, Math.max(4, radios.length > 0 ? radios[Math.floor(radios.length / 2)]! : 7));
  const salida = [...pequenos];
  for (const c of grandes) {
    const dentro = new Uint8Array(w * h);
    for (let k = 0; k < c.indices.length; k++) dentro[c.indices[k]!] = 1;
    const paso = 2 * r0 * 0.95;
    let fila = 0;
    for (let y = c.minY + r0; y <= c.maxY - r0 * 0.5; y += paso * 0.866, fila++) {
      for (let x = c.minX + r0 + (fila % 2 ? paso / 2 : 0); x <= c.maxX - r0 * 0.5; x += paso) {
        if (dentro[Math.round(y) * w + Math.round(x)]) salida.push({ x, y, r: r0 });
      }
    }
  }
  return salida.slice(0, 1500);
}

/** Reduce el lado mayor de una imagen RGBA a `max` px (vecino más cercano: es solo para analizar). */
export function reducirImagen(img: ImagenPix, max: number): ImagenPix {
  const k = Math.max(img.ancho, img.alto) / max;
  if (k <= 1) return img;
  const w = Math.round(img.ancho / k);
  const h = Math.round(img.alto / k);
  const datos = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (Math.min(img.alto - 1, Math.floor(y * k)) * img.ancho + Math.min(img.ancho - 1, Math.floor(x * k))) * 4;
      datos.set(img.datos.subarray(o, o + 4), (y * w + x) * 4);
    }
  }
  return { ancho: w, alto: h, datos };
}

export type { Pt };
