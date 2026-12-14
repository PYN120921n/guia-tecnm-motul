import { ORDEN_CATEGORIA, CATEGORIAS_VISIBLES, type Categoria } from "@/modules/config";
import type { ContenidoMapa } from "./esquemas";
import { normalizar } from "./normalizar";

/**
 * Buscador (Datos.pde: construirEntidades + buscar). Lógica pura y sin conexión:
 * la misma puntuación que la función SQL public.buscar_entidades(); una prueba de
 * integración compara ambos resultados.
 */

export interface Entidad {
  cat: Categoria;
  codigo: string;
  titulo: string;
  subtitulo: string;
  /** Título normalizado (minúsculas, sin acentos). */
  tituloNorm: string;
  /** Texto normalizado donde se busca (título + subtítulo + datos extra). */
  busca: string;
  edificioCodigo: string | null;
  espacioCodigo: string | null;
  ordenCat: number;
  orden: number;
}

const porOrden = <T extends { orden: number; codigo: string }>(a: T, b: T): number =>
  a.orden - b.orden || (a.codigo < b.codigo ? -1 : a.codigo > b.codigo ? 1 : 0);

function ubicacion(nombreEdificio: string, pisos: number, piso: number): string {
  return `${nombreEdificio} · ${pisos > 1 ? (piso === 1 ? "planta baja" : "planta alta") : "planta baja"}`;
}

/** Construye la lista de entidades buscables (incluye docentes; el filtro decide si se ofrecen). */
export function construirEntidades(c: ContenidoMapa): Entidad[] {
  const ed = new Map(c.edificios.map((e) => [e.codigo, e]));
  const esp = new Map(c.espacios.map((e) => [e.codigo, e]));
  const salida: Entidad[] = [];

  const agrega = (
    cat: Categoria,
    codigo: string,
    orden: number,
    titulo: string,
    subtitulo: string,
    extra: string,
    edificioCodigo: string | null,
    espacioCodigo: string | null,
  ) =>
    salida.push({
      cat,
      codigo,
      titulo,
      subtitulo,
      tituloNorm: normalizar(titulo),
      busca: normalizar(`${titulo} ${subtitulo} ${extra}`),
      edificioCodigo,
      espacioCodigo,
      ordenCat: ORDEN_CATEGORIA[cat],
      orden,
    });

  for (const b of [...c.edificios].sort(porOrden)) {
    const ex = b.codigo.length === 1 ? `edificio ${b.codigo} ${b.codigo}` : "";
    agrega("edificio", b.codigo, b.orden, b.nombre, b.subtitulo, `${ex} ${b.tipo} ${b.descripcion}`, b.codigo, null);
  }

  for (const e of [...c.espacios].sort(porOrden)) {
    const b = ed.get(e.edificio_codigo);
    if (!b) continue;
    agrega(
      "espacio",
      e.codigo,
      e.orden,
      e.nombre,
      `${ubicacion(b.nombre, b.pisos, e.piso)} · ${e.tipo}`,
      `${e.etiqueta} ${b.codigo} ${e.descripcion}`,
      b.codigo,
      e.codigo,
    );
  }

  for (const p of [...c.personal].sort(porOrden)) {
    const lugar = p.espacio_codigo ? esp.get(p.espacio_codigo) : undefined;
    const edificio = lugar ? ed.get(lugar.edificio_codigo) : p.edificio_codigo ? ed.get(p.edificio_codigo) : undefined;
    const esProfesor = p.categoria === "Profesor";
    const sub = esProfesor ? `Docente · ${p.area}` : p.area;
    const ub = lugar ? `${lugar.nombre} ${edificio?.nombre ?? ""}` : edificio ? edificio.nombre : "";
    agrega(
      esProfesor ? "profesor" : "administrativo",
      p.codigo,
      p.orden,
      p.nombre,
      sub,
      `${p.puesto} ${p.area} ${ub} ${p.titular} ${p.descripcion}`,
      edificio?.codigo ?? null,
      lugar?.codigo ?? null,
    );
  }

  for (const k of [...c.carreras].sort(porOrden)) {
    agrega("carrera", k.codigo, k.orden, k.nombre, `${k.siglas} · carrera de ingeniería`, `${k.siglas} ingenieria ${k.descripcion}`, null, null);
  }

  for (const x of [...c.extraescolares].sort(porOrden)) {
    const lugar = x.espacio_codigo ? esp.get(x.espacio_codigo) : undefined;
    const edificio = lugar ? ed.get(lugar.edificio_codigo) : x.edificio_codigo ? ed.get(x.edificio_codigo) : undefined;
    agrega("extraescolar", x.codigo, x.orden, x.nombre, edificio?.nombre ?? "", `${x.descripcion} ${x.instructor}`, edificio?.codigo ?? null, lugar?.codigo ?? null);
  }

  return salida;
}

/** Mapa término → alternativas, a partir de la tabla "sinonimos". */
export function mapaSinonimos(
  filas: ReadonlyArray<{ termino: string; alternativa: string }>,
): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const { termino, alternativa } of filas) {
    const lista = m.get(termino);
    if (lista) lista.push(alternativa);
    else m.set(termino, [alternativa]);
  }
  return m;
}

/** Término + sinónimos + plurales (Datos.alternativas()). El primero es el término original. */
export function alternativas(token: string, sinonimos: ReadonlyMap<string, readonly string[]>): string[] {
  const a = [token];
  for (const s of sinonimos.get(token) ?? []) a.push(s);
  if (token.length > 3 && token.endsWith("es")) a.push(token.slice(0, -2));
  if (token.length > 3 && token.endsWith("s")) a.push(token.slice(0, -1));
  return a;
}

// ── Tolerancia a errores: similitud de trigramas (mismo algoritmo que pg_trgm.similarity) ──

function trigramas(texto: string): Set<string> {
  const set = new Set<string>();
  for (const palabra of texto.toLowerCase().split(/[^a-z0-9]+/)) {
    if (!palabra) continue;
    const p = `  ${palabra} `;
    for (let i = 0; i + 3 <= p.length; i++) set.add(p.slice(i, i + 3));
  }
  return set;
}

export function similitud(a: string, b: string): number {
  const A = trigramas(a);
  const B = trigramas(b);
  if (A.size === 0 || B.size === 0) return 0;
  let comunes = 0;
  for (const t of A) if (B.has(t)) comunes++;
  return comunes / (A.size + B.size - comunes);
}

/** Umbral de similitud por palabra para aceptar una coincidencia aproximada. */
export const UMBRAL_APROXIMADA = 0.5;
const redondear = (n: number): number => Math.round(n * 1e6) / 1e6;

export interface OpcionesBusqueda {
  /** Categorías a incluir. Por defecto las visibles del buscador (sin docentes). */
  categorias?: readonly Categoria[];
  max?: number;
  sinonimos?: ReadonlyMap<string, readonly string[]>;
}

export interface ResultadoBusqueda {
  entidad: Entidad;
  puntaje: number;
  coincidencia: "exacta" | "aproximada";
}

/**
 * Búsqueda por tokens (todos deben coincidir) con puntuación del original:
 *   título empieza con el término 6 · palabra del título 5 · dentro del título 3
 *   palabra del texto de búsqueda 1.5 · en cualquier parte 0.5
 *   alternativa/sinónimo ×0.85 · título igual a la consulta +8 · edificio +1.2 · carrera +1.0
 * Si un token no aparece, se intenta una coincidencia aproximada por palabras del título.
 */
export function buscar(entidades: readonly Entidad[], consulta: string, opciones: OpcionesBusqueda = {}): ResultadoBusqueda[] {
  const nq = normalizar(consulta).trim();
  if (nq.length === 0) return [];
  const max = Math.max(1, opciones.max ?? 8);
  const cats = new Set<Categoria>(opciones.categorias ?? CATEGORIAS_VISIBLES);
  const sinonimos = opciones.sinonimos ?? new Map<string, string[]>();
  const toks = nq.split(" ").filter((t) => t.length > 0);
  const alts = toks.map((t) => alternativas(t, sinonimos));

  const exactos: ResultadoBusqueda[] = [];
  const vistos = new Set<string>();

  for (const e of entidades) {
    if (!cats.has(e.cat)) continue;
    let s = 0;
    let ok = true;
    for (let k = 0; k < toks.length && ok; k++) {
      let mejor = -1;
      alts[k]!.forEach((t, idx) => {
        const ix = e.busca.indexOf(t);
        if (ix < 0) return;
        const it = e.tituloNorm.indexOf(t);
        let p: number;
        if (it === 0) p = 6;
        else if (it > 0 && e.tituloNorm.charAt(it - 1) === " ") p = 5;
        else if (it > 0) p = 3;
        else if (ix === 0 || e.busca.charAt(ix - 1) === " ") p = 1.5;
        else p = 0.5;
        if (idx > 0) p *= 0.85;
        if (p > mejor) mejor = p;
      });
      if (mejor < 0) ok = false;
      else s += mejor;
    }
    if (!ok) continue;
    if (e.tituloNorm === nq) s += 8;
    if (e.cat === "edificio") s += 1.2;
    else if (e.cat === "carrera") s += 1.0;
    exactos.push({ entidad: e, puntaje: redondear(s), coincidencia: "exacta" });
    vistos.add(`${e.cat}:${e.codigo}`);
  }

  const aproximados: ResultadoBusqueda[] = [];
  for (const e of entidades) {
    if (!cats.has(e.cat) || vistos.has(`${e.cat}:${e.codigo}`)) continue;
    const palabras = e.tituloNorm.split(" ").filter((p) => p.length > 0);
    if (palabras.length === 0) continue;
    let suma = 0;
    let ok = true;
    for (const tok of toks) {
      let mejor = 0;
      for (const p of palabras) mejor = Math.max(mejor, similitud(p, tok));
      if (mejor < UMBRAL_APROXIMADA) {
        ok = false;
        break;
      }
      suma += mejor;
    }
    if (ok) aproximados.push({ entidad: e, puntaje: redondear(3.5 * (suma / toks.length)), coincidencia: "aproximada" });
  }

  return [...exactos, ...aproximados]
    .sort(
      (a, b) =>
        b.puntaje - a.puntaje ||
        a.entidad.ordenCat - b.entidad.ordenCat ||
        a.entidad.orden - b.entidad.orden ||
        (a.entidad.codigo < b.entidad.codigo ? -1 : a.entidad.codigo > b.entidad.codigo ? 1 : 0),
    )
    .slice(0, max);
}
