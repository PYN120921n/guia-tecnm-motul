import { ENTRADA_REF } from "@/modules/config";
import type { ContenidoMapa } from "./esquemas";
import { areaFirmada, distanciaAlBorde, esPoligonoSimple, esRectangulo } from "./geometria";
import type { Hallazgo } from "./hallazgos";

/**
 * Comprobaciones de calidad del contenido del mapa (referencias, geometría, grafo).
 * Las usan el seed y el CI hoy, y el editor del administrador en la Fase 4
 * ("toda puerta y punto de salida alcanzable, sin nodos aislados ni polígonos inválidos").
 */

/** Distancia máxima (unidades) entre la puerta de un edificio y su borde. */
const TOLERANCIA_PUERTA_BORDE = 1.5;
/** Distancia máxima entre la puerta declarada del edificio y su nodo "puerta" del grafo. */
const TOLERANCIA_PUERTA_NODO = 1.5;

function duplicados(valores: readonly string[]): string[] {
  const vistos = new Set<string>();
  const dup = new Set<string>();
  for (const v of valores) (vistos.has(v) ? dup : vistos).add(v);
  return [...dup];
}

export function validarContenido(c: ContenidoMapa): Hallazgo[] {
  const h: Hallazgo[] = [];
  const error = (codigo: string, mensaje: string, tabla: string, ref?: string) =>
    h.push({ severidad: "error", codigo, mensaje, tabla, ...(ref ? { ref } : {}) });
  const aviso = (codigo: string, mensaje: string, tabla: string, ref?: string) =>
    h.push({ severidad: "aviso", codigo, mensaje, tabla, ...(ref ? { ref } : {}) });

  // ── códigos únicos ───────────────────────────────────────────────────────
  const unicos: ReadonlyArray<readonly [string, readonly string[]]> = [
    ["edificios", c.edificios.map((e) => e.codigo)],
    ["espacios", c.espacios.map((e) => e.codigo)],
    ["carreras", c.carreras.map((e) => e.codigo)],
    ["personal", c.personal.map((e) => e.codigo)],
    ["extraescolares", c.extraescolares.map((e) => e.codigo)],
    ["puntos_salida", c.puntos_salida.map((e) => e.codigo)],
    ["grafo_nodos", c.grafo.nodos.map((n) => n.id)],
  ];
  for (const [tabla, codigos] of unicos) {
    for (const d of duplicados(codigos)) error("codigo_duplicado", `Código repetido en ${tabla}: ${d}`, tabla, d);
  }

  const ed = new Map(c.edificios.map((e) => [e.codigo, e]));
  const esp = new Map(c.espacios.map((e) => [e.codigo, e]));
  const car = new Set(c.carreras.map((e) => e.codigo));
  const nodos = new Map(c.grafo.nodos.map((n) => [n.id, n]));

  // ── edificios: geometría y puerta ────────────────────────────────────────
  for (const e of c.edificios) {
    if (Math.abs(areaFirmada(e.poligono)) < 1) error("poligono_invalido", `${e.codigo}: el polígono tiene área casi nula`, "edificios", e.codigo);
    else if (!esPoligonoSimple(e.poligono)) error("poligono_invalido", `${e.codigo}: el polígono se cruza a sí mismo`, "edificios", e.codigo);

    const d = distanciaAlBorde([e.puerta_x, e.puerta_y], e.poligono);
    if (d > TOLERANCIA_PUERTA_BORDE) {
      aviso("puerta_lejos_del_borde", `${e.codigo}: la puerta está a ${d.toFixed(1)} u del borde del polígono`, "edificios", e.codigo);
    }

    const puertas = c.grafo.nodos.filter((n) => n.tipo === "puerta" && n.edificio_codigo === e.codigo);
    if (puertas.length === 0) {
      error("edificio_sin_puerta", `${e.codigo}: no tiene nodo "puerta" en el grafo (no se puede llegar)`, "edificios", e.codigo);
    } else {
      const cerca = puertas.some((n) => Math.hypot(n.x - e.puerta_x, n.y - e.puerta_y) <= TOLERANCIA_PUERTA_NODO);
      if (!cerca) aviso("puerta_desalineada", `${e.codigo}: el nodo puerta no coincide con la puerta del edificio`, "edificios", e.codigo);
    }

    if (e.es_zona !== e.alto <= 0.1) aviso("es_zona_incoherente", `${e.codigo}: es_zona no coincide con el alto`, "edificios", e.codigo);
  }

  // ── espacios ─────────────────────────────────────────────────────────────
  const conEspacios = new Set<string>();
  for (const e of c.espacios) {
    const b = ed.get(e.edificio_codigo);
    if (!b) {
      error("ref_inexistente", `${e.codigo}: el edificio "${e.edificio_codigo}" no existe`, "espacios", e.codigo);
      continue;
    }
    conEspacios.add(b.codigo);
    if (e.piso > Math.max(b.pisos, 1)) {
      error("piso_fuera_de_rango", `${e.codigo}: piso ${e.piso} en un edificio de ${b.pisos} piso(s)`, "espacios", e.codigo);
    }
  }
  for (const codigo of conEspacios) {
    const b = ed.get(codigo)!;
    if (!esRectangulo(b.poligono)) {
      aviso("sin_interior", `${codigo}: tiene espacios pero su polígono no es rectangular; no se mostrará el interior`, "edificios", codigo);
    }
  }

  // ── referencias de personal / extraescolares / carreras ──────────────────
  for (const p of c.personal) {
    if (p.espacio_codigo && !esp.has(p.espacio_codigo)) error("ref_inexistente", `${p.codigo}: espacio "${p.espacio_codigo}" no existe`, "personal", p.codigo);
    if (p.edificio_codigo && !ed.has(p.edificio_codigo)) error("ref_inexistente", `${p.codigo}: edificio "${p.edificio_codigo}" no existe`, "personal", p.codigo);
    if (p.carrera_codigo && !car.has(p.carrera_codigo)) error("ref_inexistente", `${p.codigo}: carrera "${p.carrera_codigo}" no existe`, "personal", p.codigo);
    if (!p.espacio_codigo && !p.edificio_codigo) aviso("sin_ubicacion", `${p.codigo}: no tiene ubicación`, "personal", p.codigo);
  }
  for (const x of c.extraescolares) {
    if (x.espacio_codigo && !esp.has(x.espacio_codigo)) error("ref_inexistente", `${x.codigo}: espacio "${x.espacio_codigo}" no existe`, "extraescolares", x.codigo);
    if (x.edificio_codigo && !ed.has(x.edificio_codigo)) error("ref_inexistente", `${x.codigo}: edificio "${x.edificio_codigo}" no existe`, "extraescolares", x.codigo);
  }
  for (const l of c.carrera_lugares) {
    if (!car.has(l.carrera_codigo)) error("ref_inexistente", `carrera_lugares: carrera "${l.carrera_codigo}" no existe`, "carrera_lugares", l.carrera_codigo);
    if (l.espacio_codigo && !esp.has(l.espacio_codigo)) error("ref_inexistente", `${l.carrera_codigo}: lugar "${l.espacio_codigo}" no existe`, "carrera_lugares", l.carrera_codigo);
    if (l.edificio_codigo && !ed.has(l.edificio_codigo)) error("ref_inexistente", `${l.carrera_codigo}: lugar "${l.edificio_codigo}" no existe`, "carrera_lugares", l.carrera_codigo);
  }

  // ── grafo ────────────────────────────────────────────────────────────────
  const adyacencia = new Map<string, string[]>();
  for (const n of c.grafo.nodos) adyacencia.set(n.id, []);
  for (const a of c.grafo.aristas) {
    const na = nodos.get(a.a);
    const nb = nodos.get(a.b);
    if (!na || !nb) {
      error("ref_inexistente", `Arista ${a.id}: extremo inexistente`, "grafo_aristas", a.id);
      continue;
    }
    adyacencia.get(a.a)!.push(a.b);
    adyacencia.get(a.b)!.push(a.a);
    const largo = Math.hypot(na.x - nb.x, na.y - nb.y);
    if (largo === 0) error("arista_nula", `Arista ${a.id}: longitud cero`, "grafo_aristas", a.id);
    else if (Math.abs(a.costo - largo) > Math.max(0.5, largo * 0.01)) {
      aviso("costo_incoherente", `Arista ${a.id}: costo ${a.costo.toFixed(1)} ≠ longitud ${largo.toFixed(1)}`, "grafo_aristas", a.id);
    }
  }
  for (const n of c.grafo.nodos) {
    if (n.edificio_codigo && !ed.has(n.edificio_codigo)) error("ref_inexistente", `Nodo ${n.id}: edificio "${n.edificio_codigo}" no existe`, "grafo_nodos", n.id);
    if (adyacencia.get(n.id)!.length === 0) error("nodo_aislado", `Nodo aislado (sin aristas): ${n.id} (${n.x}, ${n.y})`, "grafo_nodos", n.id);
  }

  const entrada =
    c.puntos_salida.find((p) => p.tipo === "entrada" && p.activo) ?? c.puntos_salida.find((p) => p.codigo === ENTRADA_REF);
  if (!entrada) {
    error("sin_entrada", "No hay un punto de salida de tipo entrada", "puntos_salida");
  } else if (!nodos.has(entrada.nodo_id)) {
    error("ref_inexistente", `Punto de salida ${entrada.codigo}: nodo inexistente`, "puntos_salida", entrada.codigo);
  } else {
    const alcanzables = alcanzablesDesde(entrada.nodo_id, adyacencia);
    const componentes = contarComponentes(adyacencia);
    if (componentes > 1) error("grafo_desconectado", `El grafo tiene ${componentes} componentes desconexas`, "grafo_nodos");
    for (const n of c.grafo.nodos) {
      if (n.tipo === "puerta" && !alcanzables.has(n.id)) {
        error("puerta_inalcanzable", `La puerta de ${n.edificio_codigo ?? n.id} no es alcanzable desde la entrada`, "grafo_nodos", n.id);
      }
    }
    for (const p of c.puntos_salida) {
      if (nodos.has(p.nodo_id) && !alcanzables.has(p.nodo_id)) {
        error("punto_salida_inalcanzable", `El punto de salida ${p.codigo} no es alcanzable desde la entrada`, "puntos_salida", p.codigo);
      }
    }
  }
  for (const p of c.puntos_salida) {
    if (!nodos.has(p.nodo_id)) error("ref_inexistente", `Punto de salida ${p.codigo}: nodo inexistente`, "puntos_salida", p.codigo);
  }

  return h;
}

function alcanzablesDesde(inicio: string, ady: ReadonlyMap<string, readonly string[]>): Set<string> {
  const visto = new Set<string>([inicio]);
  const pila = [inicio];
  while (pila.length > 0) {
    const u = pila.pop()!;
    for (const v of ady.get(u) ?? []) {
      if (!visto.has(v)) {
        visto.add(v);
        pila.push(v);
      }
    }
  }
  return visto;
}

function contarComponentes(ady: ReadonlyMap<string, readonly string[]>): number {
  const visto = new Set<string>();
  let n = 0;
  for (const id of ady.keys()) {
    if (visto.has(id)) continue;
    n++;
    for (const v of alcanzablesDesde(id, ady)) visto.add(v);
  }
  return n;
}

// ── Completitud: cuántos datos siguen como EJEMPLO ───────────────────────────

export interface FilaCompletitud {
  tabla: string;
  total: number;
  ejemplo: number;
}

export function resumenCompletitud(c: ContenidoMapa): FilaCompletitud[] {
  const cuenta = (tabla: string, filas: ReadonlyArray<{ ejemplo: boolean }>): FilaCompletitud => ({
    tabla,
    total: filas.length,
    ejemplo: filas.filter((f) => f.ejemplo).length,
  });
  return [
    cuenta("edificios", c.edificios),
    cuenta("espacios", c.espacios),
    cuenta("personal", c.personal),
    cuenta("carreras", c.carreras),
    cuenta("extraescolares", c.extraescolares),
    cuenta("textos", c.textos),
    cuenta("puntos_salida", c.puntos_salida),
    cuenta("pois", c.pois),
    cuenta("planos", c.planos),
  ];
}
