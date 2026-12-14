import { ALTO_ZONA_MAX } from "@/modules/config";
import {
  escribirEstilo, leerEstilo, orientarPositivo, puntoMasCercanoEnBorde, redondear, rotarPoligono, trasladarPoligono, escalarPoligono,
  centroidePromedio, areaAbsoluta, limpiarVertices,
  type Arbol, type Arista, type Edificio, type MapaPublicado, type Nodo, type Pt, type PuntoSalida,
} from "@/modules/datos";
import { crearPrng, aleatorioEn } from "@/modules/escena/prng";
import { presetPorId, type Preset } from "./presets";
import { nuevoUuid } from "./uuid";

/** Operaciones puras sobre el mapa editable: cada una devuelve un mapa nuevo (el editor las apila para deshacer). */
export type Doc = MapaPublicado;
type P = [number, number];

const dist = (a: Pt, b: Pt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const r1 = (n: number): number => redondear(n, 1);

export const CODIGO_ENTRADA = "ENTRADA";

// ── utilidades ──────────────────────────────────────────────────────────────────────────────────

export function nuevoCodigo(existentes: Iterable<string>, prefijo: string, max = 24): string {
  const usados = new Set(existentes);
  for (let n = 1; n < 10000; n++) {
    const c = `${prefijo}${String(n).padStart(2, "0")}`.slice(0, max);
    if (!usados.has(c)) return c;
  }
  return `${prefijo}${Date.now()}`.slice(0, max);
}

export function nombreUnico(existentes: Iterable<string>, base: string): string {
  const usados = new Set([...existentes].map((n) => n.toLowerCase()));
  if (!usados.has(base.toLowerCase())) return base;
  for (let n = 2; n < 1000; n++) if (!usados.has(`${base} ${n}`.toLowerCase())) return `${base} ${n}`;
  return `${base} ${Date.now()}`;
}

export const esZonaPlana = (alto: number): boolean => alto <= ALTO_ZONA_MAX;

const nodosPorEdificio = (doc: Doc, codigo: string): Nodo[] => doc.grafo.nodos.filter((n) => n.edificio_codigo === codigo);
const nodoDeEntrada = (doc: Doc): Nodo | undefined => {
  const punto = doc.puntos_salida.find((p) => p.tipo === "entrada" && p.activo) ?? doc.puntos_salida.find((p) => p.codigo === CODIGO_ENTRADA);
  return punto ? doc.grafo.nodos.find((n) => n.id === punto.nodo_id) : undefined;
};

// ── grafo ───────────────────────────────────────────────────────────────────────────────────────

export function conectar(doc: Doc, a: string, b: string): Doc {
  if (a === b) return doc;
  if (doc.grafo.aristas.some((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))) return doc;
  const na = doc.grafo.nodos.find((n) => n.id === a);
  const nb = doc.grafo.nodos.find((n) => n.id === b);
  if (!na || !nb) return doc;
  const costo = Math.max(0.1, r1(dist([na.x, na.y], [nb.x, nb.y])));
  const arista: Arista = { id: nuevoUuid(), a, b, costo, accesible: true, techada: false };
  return { ...doc, grafo: { ...doc.grafo, aristas: [...doc.grafo.aristas, arista] } };
}

export function agregarNodo(doc: Doc, x: number, y: number, tipo: Nodo["tipo"] = "camino", edificio: string | null = null, etiqueta = ""): { doc: Doc; id: string } {
  const nodo: Nodo = { id: nuevoUuid(), x: r1(x), y: r1(y), piso: 1, tipo, edificio_codigo: edificio, etiqueta, ejemplo: false };
  return { doc: { ...doc, grafo: { ...doc.grafo, nodos: [...doc.grafo.nodos, nodo] } }, id: nodo.id };
}

export function moverNodo(doc: Doc, id: string, x: number, y: number): Doc {
  const nodos = doc.grafo.nodos.map((n) => (n.id === id ? { ...n, x: r1(x), y: r1(y) } : n));
  return normalizarCostos({ ...doc, grafo: { ...doc.grafo, nodos } });
}

export function borrarNodo(doc: Doc, id: string): Doc {
  const nodo = doc.grafo.nodos.find((n) => n.id === id);
  if (!nodo) return doc;
  if (doc.puntos_salida.some((p) => p.nodo_id === id)) return doc; // la entrada se mueve, no se borra
  return {
    ...doc,
    grafo: { nodos: doc.grafo.nodos.filter((n) => n.id !== id), aristas: doc.grafo.aristas.filter((e) => e.a !== id && e.b !== id) },
  };
}

export function borrarArista(doc: Doc, id: string): Doc {
  return { ...doc, grafo: { ...doc.grafo, aristas: doc.grafo.aristas.filter((e) => e.id !== id) } };
}

/** Recalcula el costo de cada arista con la longitud real entre sus nodos. */
export function normalizarCostos(doc: Doc): Doc {
  const porId = new Map(doc.grafo.nodos.map((n) => [n.id, n]));
  const aristas = doc.grafo.aristas.map((e) => {
    const a = porId.get(e.a);
    const b = porId.get(e.b);
    if (!a || !b) return e;
    const costo = Math.max(0.1, r1(dist([a.x, a.y], [b.x, b.y])));
    return Math.abs(costo - e.costo) > 0.05 ? { ...e, costo } : e;
  });
  return { ...doc, grafo: { ...doc.grafo, aristas } };
}

/** Nodo más cercano a (x, y) que cumpla el filtro. */
export function nodoCercano(doc: Doc, x: number, y: number, filtro?: (n: Nodo) => boolean): Nodo | null {
  let mejor: Nodo | null = null;
  let dm = Infinity;
  for (const n of doc.grafo.nodos) {
    if (filtro && !filtro(n)) continue;
    const d = (n.x - x) ** 2 + (n.y - y) ** 2;
    if (d < dm) {
      dm = d;
      mejor = n;
    }
  }
  return mejor;
}

const gradoDe = (doc: Doc, id: string): number => doc.grafo.aristas.reduce((n, e) => n + (e.a === id || e.b === id ? 1 : 0), 0);

// ── entrada ─────────────────────────────────────────────────────────────────────────────────────

/** Coloca (o mueve) la entrada principal. Crea el nodo y el punto de salida si no existen. */
export function fijarEntrada(doc: Doc, x: number, y: number): { doc: Doc; id: string } {
  const previo = nodoDeEntrada(doc);
  if (previo) return { doc: moverNodo(doc, previo.id, x, y), id: previo.id };
  const { doc: con, id } = agregarNodo(doc, x, y, "entrada", null, CODIGO_ENTRADA);
  const punto: PuntoSalida = {
    codigo: CODIGO_ENTRADA, nombre: "Entrada principal", descripcion: "", tipo: "entrada", nodo_id: id,
    orientacion: 0, piso: 1, activo: true, orden: 0, ejemplo: false,
  };
  let r: Doc = { ...con, puntos_salida: [...con.puntos_salida.filter((p) => p.codigo !== CODIGO_ENTRADA), punto] };
  const vecino = nodoCercano(r, x, y, (n) => n.id !== id && n.tipo !== "puerta") ?? nodoCercano(r, x, y, (n) => n.id !== id);
  if (vecino) r = conectar(r, id, vecino.id);
  return { doc: r, id };
}

export function fijarOrientacionEntrada(doc: Doc, grados: number): Doc {
  const g = ((grados % 360) + 360) % 360;
  return { ...doc, puntos_salida: doc.puntos_salida.map((p) => (p.tipo === "entrada" || p.codigo === CODIGO_ENTRADA ? { ...p, orientacion: g } : p)) };
}

// ── puertas ─────────────────────────────────────────────────────────────────────────────────────

/** Punto medio del lado del polígono más cercano a los caminos (o a la entrada; si no hay, el lado sur). */
export function puertaPredeterminada(poligono: readonly Pt[], doc: Doc): P {
  const refs: Pt[] = doc.grafo.nodos.filter((n) => n.tipo !== "puerta").map((n) => [n.x, n.y] as Pt);
  let mejor: P = [poligono[0]![0], poligono[0]![1]];
  let mejorPuntaje = Infinity;
  for (let i = 0; i < poligono.length; i++) {
    const a = poligono[i]!;
    const b = poligono[(i + 1) % poligono.length]!;
    const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const puntaje = refs.length > 0 ? Math.min(...refs.map((r) => dist(m, r))) : -m[1];
    if (puntaje < mejorPuntaje) {
      mejorPuntaje = puntaje;
      mejor = m;
    }
  }
  return [r1(mejor[0]), r1(mejor[1])];
}

/**
 * Garantiza que el edificio tenga nodo «puerta» en su puerta y que esté conectado al grafo
 * (a la entrada o al camino más cercano). Sin eso la guía no podría llegar al edificio.
 */
export function asegurarPuerta(doc: Doc, codigo: string): Doc {
  const e = doc.edificios.find((x) => x.codigo === codigo);
  if (!e) return doc;
  let r = doc;
  let puerta = nodosPorEdificio(r, codigo).find((n) => n.tipo === "puerta");
  if (!puerta) {
    const nuevo = agregarNodo(r, e.puerta_x, e.puerta_y, "puerta", codigo);
    r = nuevo.doc;
    puerta = r.grafo.nodos.find((n) => n.id === nuevo.id)!;
  } else if (dist([puerta.x, puerta.y], [e.puerta_x, e.puerta_y]) > 0.4) {
    r = moverNodo(r, puerta.id, e.puerta_x, e.puerta_y);
  }
  const id = puerta.id;
  if (gradoDe(r, id) === 0) {
    const vecino = nodoCercano(r, e.puerta_x, e.puerta_y, (n) => n.id !== id && n.tipo !== "puerta") ?? nodoCercano(r, e.puerta_x, e.puerta_y, (n) => n.id !== id);
    if (vecino) r = conectar(r, id, vecino.id);
  }
  return r;
}

export function fijarPuerta(doc: Doc, codigo: string, punto: Pt): Doc {
  const e = doc.edificios.find((x) => x.codigo === codigo);
  if (!e) return doc;
  const q = puntoMasCercanoEnBorde(punto, e.poligono).punto;
  const edificios = doc.edificios.map((x) => (x.codigo === codigo ? { ...x, puerta_x: r1(q[0]), puerta_y: r1(q[1]) } : x));
  return asegurarPuerta({ ...doc, edificios }, codigo);
}

// ── edificios y zonas ───────────────────────────────────────────────────────────────────────────

export function crearEdificio(doc: Doc, preset: Preset, poligono: readonly Pt[], nombre?: string): { doc: Doc; codigo: string } {
  const codigo = nuevoCodigo(doc.edificios.map((e) => e.codigo), preset.prefijo);
  const poli = orientarPositivo(poligono).map(([x, y]): P => [r1(x), r1(y)]);
  const [px, py] = puertaPredeterminada(poli, doc);
  const edificio: Edificio = {
    codigo,
    nombre: nombre ?? nombreUnico(doc.edificios.map((e) => e.nombre), preset.nombre),
    subtitulo: "",
    tipo: preset.tipo,
    descripcion: "",
    horario: "",
    pisos: preset.pisos,
    alto: preset.alto,
    color: preset.color,
    poligono: poli,
    puerta_x: px,
    puerta_y: py,
    es_zona: preset.zona,
    fotos: [],
    orden: Math.max(0, ...doc.edificios.map((e) => e.orden)) + 10,
    ejemplo: false,
  };
  return { doc: asegurarPuerta({ ...doc, edificios: [...doc.edificios, edificio] }, codigo), codigo };
}

/** Cambia datos del edificio y mantiene coherentes zona, alto y plantas. */
export function actualizarEdificio(doc: Doc, codigo: string, parche: Partial<Edificio>): Doc {
  const edificios = doc.edificios.map((e) => {
    if (e.codigo !== codigo) return e;
    const m: Edificio = { ...e, ...parche, codigo: e.codigo };
    m.es_zona = esZonaPlana(m.alto);
    if (m.es_zona) m.pisos = 0;
    else if (m.pisos < 1) m.pisos = 1;
    return m;
  });
  return { ...doc, edificios };
}

export function reemplazarPoligono(doc: Doc, codigo: string, poligono: readonly Pt[]): Doc {
  const e = doc.edificios.find((x) => x.codigo === codigo);
  if (!e || poligono.length < 3) return doc;
  const poli = poligono.map(([x, y]): P => [r1(x), r1(y)]);
  // Si la puerta quedó lejos del nuevo borde, se acerca al borde.
  const cerca = puntoMasCercanoEnBorde([e.puerta_x, e.puerta_y], poli);
  const puerta: P = cerca.distancia > 1 ? [r1(cerca.punto[0]), r1(cerca.punto[1])] : [e.puerta_x, e.puerta_y];
  const r = { ...doc, edificios: doc.edificios.map((x) => (x.codigo === codigo ? { ...x, poligono: poli, puerta_x: puerta[0], puerta_y: puerta[1] } : x)) };
  return asegurarPuerta(r, codigo);
}

function transformarEdificio(doc: Doc, codigo: string, f: (p: readonly Pt[]) => P[], g: (p: Pt) => P): Doc {
  const e = doc.edificios.find((x) => x.codigo === codigo);
  if (!e) return doc;
  const nueva = f(e.poligono).map(([x, y]): P => [r1(x), r1(y)]);
  const puerta = g([e.puerta_x, e.puerta_y]);
  const edificios = doc.edificios.map((x) => (x.codigo === codigo ? { ...x, poligono: nueva, puerta_x: r1(puerta[0]), puerta_y: r1(puerta[1]) } : x));
  const nodos = doc.grafo.nodos.map((n) => (n.edificio_codigo === codigo && n.tipo === "puerta" ? { ...n, x: r1(puerta[0]), y: r1(puerta[1]) } : n));
  return normalizarCostos({ ...doc, edificios, grafo: { ...doc.grafo, nodos } });
}

export const moverEdificio = (doc: Doc, codigo: string, dx: number, dy: number): Doc =>
  transformarEdificio(doc, codigo, (p) => trasladarPoligono(p, dx, dy), (q) => [q[0] + dx, q[1] + dy]);

export function rotarEdificio(doc: Doc, codigo: string, radianes: number): Doc {
  const e = doc.edificios.find((x) => x.codigo === codigo);
  if (!e) return doc;
  const c = centroidePromedio(e.poligono);
  return transformarEdificio(doc, codigo, (p) => rotarPoligono(p, c, radianes), (q) => {
    const [x, y] = rotarPoligono([q], c, radianes)[0]!;
    return [x, y];
  });
}

export function escalarEdificio(doc: Doc, codigo: string, k: number): Doc {
  const e = doc.edificios.find((x) => x.codigo === codigo);
  if (!e || k <= 0) return doc;
  const c = centroidePromedio(e.poligono);
  return transformarEdificio(doc, codigo, (p) => escalarPoligono(p, c, k), (q) => {
    const [x, y] = escalarPoligono([q], c, k)[0]!;
    return [x, y];
  });
}

export function duplicarEdificio(doc: Doc, codigo: string, desplazamiento = 28): { doc: Doc; codigo: string } | null {
  const e = doc.edificios.find((x) => x.codigo === codigo);
  if (!e) return null;
  const nuevo = nuevoCodigo(doc.edificios.map((x) => x.codigo), codigo.replace(/\d+$/, "") || "E");
  const copia: Edificio = {
    ...e,
    codigo: nuevo,
    nombre: nombreUnico(doc.edificios.map((x) => x.nombre), `${e.nombre} (copia)`),
    poligono: trasladarPoligono(e.poligono, desplazamiento, desplazamiento),
    puerta_x: r1(e.puerta_x + desplazamiento),
    puerta_y: r1(e.puerta_y + desplazamiento),
    orden: Math.max(...doc.edificios.map((x) => x.orden)) + 10,
    ejemplo: false,
  };
  return { doc: asegurarPuerta({ ...doc, edificios: [...doc.edificios, copia] }, nuevo), codigo: nuevo };
}

/** Quita el edificio con sus espacios, su puerta y las referencias que otros datos tenían hacia él. */
export function borrarEdificio(doc: Doc, codigo: string): Doc {
  const espacios = new Set(doc.espacios.filter((e) => e.edificio_codigo === codigo).map((e) => e.codigo));
  const idsNodos = new Set(doc.grafo.nodos.filter((n) => n.edificio_codigo === codigo).map((n) => n.id));
  const protegidos = new Set(doc.puntos_salida.map((p) => p.nodo_id));
  for (const id of protegidos) idsNodos.delete(id);
  return {
    ...doc,
    edificios: doc.edificios.filter((e) => e.codigo !== codigo),
    espacios: doc.espacios.filter((e) => e.edificio_codigo !== codigo),
    carrera_lugares: doc.carrera_lugares.filter((l) => l.edificio_codigo !== codigo && !(l.espacio_codigo && espacios.has(l.espacio_codigo))),
    personal: doc.personal.map((p) => ({
      ...p,
      edificio_codigo: p.edificio_codigo === codigo ? null : p.edificio_codigo,
      espacio_codigo: p.espacio_codigo && espacios.has(p.espacio_codigo) ? null : p.espacio_codigo,
    })),
    extraescolares: doc.extraescolares.map((x) => ({
      ...x,
      edificio_codigo: x.edificio_codigo === codigo ? null : x.edificio_codigo,
      espacio_codigo: x.espacio_codigo && espacios.has(x.espacio_codigo) ? null : x.espacio_codigo,
    })),
    pois: doc.pois.map((p) => (p.edificio_codigo === codigo ? { ...p, edificio_codigo: null } : p)),
    grafo: {
      nodos: doc.grafo.nodos
        .filter((n) => !idsNodos.has(n.id))
        .map((n) => (n.edificio_codigo === codigo ? { ...n, edificio_codigo: null } : n)),
      aristas: doc.grafo.aristas.filter((e) => !idsNodos.has(e.a) && !idsNodos.has(e.b)),
    },
  };
}

// ── espacios (aulas, labs, oficinas) ────────────────────────────────────────────────────────────

export function agregarEspacio(doc: Doc, edificio: string, piso: number, nombre: string, tipo: string, ancho = 1): { doc: Doc; codigo: string } {
  const prefijo = `${edificio}-`;
  const codigo = nuevoCodigo(doc.espacios.map((e) => e.codigo), prefijo, 32);
  const orden = Math.max(0, ...doc.espacios.filter((e) => e.edificio_codigo === edificio && e.piso === piso).map((e) => e.orden)) + 10;
  return {
    doc: {
      ...doc,
      espacios: [
        ...doc.espacios,
        { codigo, edificio_codigo: edificio, piso, nombre, etiqueta: nombre.slice(0, 18), tipo, ancho, descripcion: "", horario: [], poligono: null, fotos: [], orden, ejemplo: false },
      ],
    },
    codigo,
  };
}

export function actualizarEspacio(doc: Doc, codigo: string, parche: Partial<MapaPublicado["espacios"][number]>): Doc {
  return { ...doc, espacios: doc.espacios.map((e) => (e.codigo === codigo ? { ...e, ...parche, codigo: e.codigo, edificio_codigo: e.edificio_codigo } : e)) };
}

export function borrarEspacio(doc: Doc, codigo: string): Doc {
  return {
    ...doc,
    espacios: doc.espacios.filter((e) => e.codigo !== codigo),
    carrera_lugares: doc.carrera_lugares.filter((l) => l.espacio_codigo !== codigo),
    personal: doc.personal.map((p) => (p.espacio_codigo === codigo ? { ...p, espacio_codigo: null } : p)),
    extraescolares: doc.extraescolares.map((x) => (x.espacio_codigo === codigo ? { ...x, espacio_codigo: null } : x)),
  };
}

// ── árboles ─────────────────────────────────────────────────────────────────────────────────────

export function agregarArbol(doc: Doc, x: number, y: number, r: number, tono = Math.random()): { doc: Doc; id: string } {
  const a: Arbol = { id: nuevoUuid(), x: r1(x), y: r1(y), r: Math.max(2, r1(r)), tono: Math.min(1, Math.max(0, redondear(tono, 2))) };
  return { doc: { ...doc, arboles: [...doc.arboles, a] }, id: a.id };
}

export const moverArbol = (doc: Doc, id: string, x: number, y: number): Doc => ({ ...doc, arboles: doc.arboles.map((a) => (a.id === id ? { ...a, x: r1(x), y: r1(y) } : a)) });
export const actualizarArbol = (doc: Doc, id: string, parche: Partial<Arbol>): Doc => ({ ...doc, arboles: doc.arboles.map((a) => (a.id === id ? { ...a, ...parche, id: a.id } : a)) });
export const borrarArboles = (doc: Doc, ids: ReadonlySet<string>): Doc => (ids.size === 0 ? doc : { ...doc, arboles: doc.arboles.filter((a) => !ids.has(a.id)) });

export function arbolesEnCirculo(doc: Doc, x: number, y: number, radio: number): string[] {
  return doc.arboles.filter((a) => dist([a.x, a.y], [x, y]) <= radio + a.r * 0.5).map((a) => a.id);
}

/** Siembra árboles dentro de un polígono con una separación mínima (aleatorio repetible). */
export function forestarPoligono(doc: Doc, poligono: readonly Pt[], separacion: number, radio: number, semilla = 11): Doc {
  const xs = poligono.map((p) => p[0]);
  const ys = poligono.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const dentro = (px: number, py: number): boolean => {
    let c = false;
    for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
      const [xi, yi] = poligono[i]!;
      const [xj, yj] = poligono[j]!;
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  const rnd = crearPrng(semilla);
  const nuevos: Arbol[] = [];
  const todos: Array<[number, number]> = doc.arboles.map((a) => [a.x, a.y]);
  const intentos = Math.min(4000, Math.ceil(((x1 - x0) * (y1 - y0)) / (separacion * separacion)) * 6);
  for (let i = 0; i < intentos && nuevos.length < 600; i++) {
    const x = aleatorioEn(rnd, x0, x1);
    const y = aleatorioEn(rnd, y0, y1);
    if (!dentro(x, y) || todos.some((t) => Math.hypot(t[0] - x, t[1] - y) < separacion)) continue;
    todos.push([x, y]);
    nuevos.push({ id: nuevoUuid(), x: r1(x), y: r1(y), r: r1(radio * aleatorioEn(rnd, 0.8, 1.25)), tono: redondear(rnd(), 2) });
  }
  return { ...doc, arboles: [...doc.arboles, ...nuevos] };
}

// ── mapa ────────────────────────────────────────────────────────────────────────────────────────

/** Escala real del mapa: `unidades` medidas en el plano equivalen a `metros` reales. */
export function aplicarCalibracion(doc: Doc, unidades: number, metros: number): Doc {
  if (unidades <= 0 || metros <= 0) return doc;
  return { ...doc, campus: { ...doc.campus, metros_por_unidad: redondear(metros / unidades, 4) } };
}

export function fijarDimensiones(doc: Doc, ancho: number, alto: number): Doc {
  return { ...doc, campus: { ...doc.campus, mapa_ancho: Math.round(ancho), mapa_alto: Math.round(alto) } };
}

export function fijarEstilo(doc: Doc, caminosDesdeGrafo: boolean): Doc {
  const actual = leerEstilo(doc.textos);
  return { ...doc, textos: escribirEstilo(doc.textos, { ...actual, caminosDesdeGrafo }) };
}

/**
 * Deja el mapa sin geometría (edificios, árboles, caminos, entrada) para modelarlo de nuevo sobre un croquis.
 * Conserva carreras, personal, extraescolares y textos; quita solo lo que apuntaba a lugares del mapa viejo.
 */
export function vaciarMapa(doc: Doc, ancho: number, alto: number): Doc {
  const base = fijarDimensiones(doc, ancho, alto);
  const estilado = { ...base, textos: escribirEstilo(base.textos, { caminosCapa: null, caminosDesdeGrafo: true }) };
  return {
    ...estilado,
    edificios: [],
    espacios: [],
    arboles: [],
    pois: [],
    planos: [],
    puntos_salida: [],
    carrera_lugares: [],
    grafo: { nodos: [], aristas: [] },
    personal: doc.personal.map((p) => ({ ...p, edificio_codigo: null, espacio_codigo: null })),
    extraescolares: doc.extraescolares.map((x) => ({ ...x, edificio_codigo: null, espacio_codigo: null })),
  };
}

// ── reparación automática ───────────────────────────────────────────────────────────────────────

/**
 * Arregla lo que impediría publicar: puertas sin nodo, nodos sueltos, grafo en pedazos, entrada ausente,
 * costos y zonas incoherentes. Devuelve el mapa corregido y una lista legible de lo que cambió.
 */
export function repararDocumento(entrada: Doc): { doc: Doc; cambios: string[] } {
  const cambios: string[] = [];
  let doc = entrada;

  // 1) zonas y plantas coherentes con el alto
  const edificios = doc.edificios.map((e) => {
    const zona = esZonaPlana(e.alto);
    const pisos = zona ? 0 : Math.max(1, e.pisos);
    if (zona !== e.es_zona || pisos !== e.pisos) {
      cambios.push(`«${e.nombre}»: se ajustaron zona y plantas al alto.`);
      return { ...e, es_zona: zona, pisos };
    }
    return e;
  });
  doc = { ...doc, edificios };

  // 2) puertas dentro del borde
  doc = {
    ...doc,
    edificios: doc.edificios.map((e) => {
      const c = puntoMasCercanoEnBorde([e.puerta_x, e.puerta_y], e.poligono);
      if (c.distancia <= 3) return e;
      cambios.push(`«${e.nombre}»: la puerta se acercó al borde del edificio.`);
      return { ...e, puerta_x: r1(c.punto[0]), puerta_y: r1(c.punto[1]) };
    }),
  };

  // 3) nodos que apuntan a edificios que ya no existen; aristas rotas
  const codigos = new Set(doc.edificios.map((e) => e.codigo));
  const nodosValidos = doc.grafo.nodos.filter((n) => !(n.tipo === "puerta" && (!n.edificio_codigo || !codigos.has(n.edificio_codigo))));
  const ids = new Set(nodosValidos.map((n) => n.id));
  const nodos2 = nodosValidos.map((n) => (n.edificio_codigo && !codigos.has(n.edificio_codigo) ? { ...n, edificio_codigo: null } : n));
  const aristas2 = doc.grafo.aristas.filter((e) => ids.has(e.a) && ids.has(e.b) && e.a !== e.b);
  if (nodos2.length !== doc.grafo.nodos.length || aristas2.length !== doc.grafo.aristas.length) cambios.push("Se quitaron nodos y caminos que apuntaban a lugares inexistentes.");
  doc = { ...doc, grafo: { nodos: nodos2, aristas: aristas2 } };

  // 4) entrada
  if (!nodoDeEntrada(doc)) {
    const xs = doc.edificios.flatMap((e) => e.poligono.map((p) => p[0]));
    const ys = doc.edificios.flatMap((e) => e.poligono.map((p) => p[1]));
    const cx = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : doc.campus.mapa_ancho / 2;
    const cy = Math.min(doc.campus.mapa_alto - 14, (ys.length ? Math.max(...ys) : doc.campus.mapa_alto * 0.8) + 40);
    doc = fijarEntrada(doc, cx, cy).doc;
    cambios.push("Se creó una entrada principal (muévela con la herramienta «Entrada»).");
  }

  // 5) cada edificio con su puerta conectada
  for (const e of doc.edificios) {
    const antes = doc.grafo.nodos.length + doc.grafo.aristas.length;
    doc = asegurarPuerta(doc, e.codigo);
    if (doc.grafo.nodos.length + doc.grafo.aristas.length !== antes) cambios.push(`«${e.nombre}»: se creó o conectó su puerta al camino.`);
  }

  // 6) nodos sueltos: se conectan al más cercano
  for (const n of doc.grafo.nodos) {
    if (gradoDe(doc, n.id) > 0) continue;
    const vecino = nodoCercano(doc, n.x, n.y, (m) => m.id !== n.id);
    if (vecino) {
      doc = conectar(doc, n.id, vecino.id);
      cambios.push("Se conectó un nodo suelto al camino más cercano.");
    }
  }

  // 7) grafo en pedazos: se une cada componente con la principal por el par de nodos más cercano
  let componentes = componentesDelGrafo(doc);
  let guarda = 0;
  while (componentes.length > 1 && guarda++ < 400) {
    const principal = componentes.find((c) => c.some((id) => doc.puntos_salida.some((p) => p.nodo_id === id))) ?? componentes[0]!;
    const resto = componentes.filter((c) => c !== principal).flat();
    const porId = new Map(doc.grafo.nodos.map((n) => [n.id, n]));
    let mejor: [string, string] | null = null;
    let dm = Infinity;
    for (const a of principal) {
      const na = porId.get(a)!;
      for (const b of resto) {
        const nb = porId.get(b)!;
        const d = (na.x - nb.x) ** 2 + (na.y - nb.y) ** 2;
        if (d < dm) {
          dm = d;
          mejor = [a, b];
        }
      }
    }
    if (!mejor) break;
    doc = conectar(doc, mejor[0], mejor[1]);
    componentes = componentesDelGrafo(doc);
    if (guarda === 1) cambios.push("Se unieron caminos que estaban separados.");
  }

  // 8) costos
  const antes = JSON.stringify(doc.grafo.aristas.map((e) => e.costo));
  doc = normalizarCostos(doc);
  if (antes !== JSON.stringify(doc.grafo.aristas.map((e) => e.costo))) cambios.push("Se recalcularon las distancias de los caminos.");
  return { doc, cambios };
}

function componentesDelGrafo(doc: Doc): string[][] {
  const padre = new Map<string, string>();
  const raiz = (x: string): string => {
    let r = x;
    while (padre.get(r) !== r) r = padre.get(r)!;
    let c = x;
    while (padre.get(c) !== r) {
      const n = padre.get(c)!;
      padre.set(c, r);
      c = n;
    }
    return r;
  };
  for (const n of doc.grafo.nodos) padre.set(n.id, n.id);
  for (const e of doc.grafo.aristas) if (padre.has(e.a) && padre.has(e.b)) padre.set(raiz(e.a), raiz(e.b));
  const grupos = new Map<string, string[]>();
  for (const n of doc.grafo.nodos) {
    const r = raiz(n.id);
    grupos.set(r, [...(grupos.get(r) ?? []), n.id]);
  }
  return [...grupos.values()];
}

/** Área total de edificios (útil para avisar de formas casi nulas antes de crearlas). */
export const areaDe = (poligono: readonly Pt[]): number => areaAbsoluta(poligono);

export { limpiarVertices, presetPorId };
