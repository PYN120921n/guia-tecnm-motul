import { distribuirInterior, type Rect } from "./bsp";
import { construirEntidades, mapaSinonimos, type Entidad } from "./buscar";
import type { Carrera, ContenidoMapa, Edificio, Espacio, Extraescolar, Personal } from "./esquemas";
import { areaFirmada, centroideVertices, esRectangulo, limites } from "./geometria";

/**
 * Índices de consulta sobre el contenido del mapa: relaciones resueltas (espacio → edificio,
 * personal → espacio, carrera → lugares…), geometría derivada y rectángulos de interior (BSP).
 * Equivale a las listas y mapas que Datos.pde arma al cargar.
 */

export interface EdificioIdx extends Edificio {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  /** Promedio de vértices (Edificio.cx / cy del original). */
  cx: number;
  cy: number;
  /** +1 si el polígono tiene área positiva (sentido antihorario en ejes x/y), −1 si no. */
  orient: 1 | -1;
  esRect: boolean;
  /** Solo los edificios rectangulares con espacios tienen interior. */
  tieneInterior: boolean;
  espacios: EspacioIdx[];
}

export interface EspacioIdx extends Espacio {
  edificio: EdificioIdx;
  /** Rectángulo del reparto BSP (null si el edificio no tiene interior). */
  rect: Rect | null;
  cxm: number;
  cym: number;
  gente: Personal[];
}

export type LugarCarrera = { tipo: "espacio"; espacio: EspacioIdx } | { tipo: "edificio"; edificio: EdificioIdx };

export interface CarreraIdx extends Carrera {
  lugares: LugarCarrera[];
}

export interface PersonalIdx extends Personal {
  espacio: EspacioIdx | null;
  edificio: EdificioIdx | null;
  carrera: CarreraIdx | null;
}

export interface ExtraIdx extends Extraescolar {
  espacio: EspacioIdx | null;
  edificio: EdificioIdx | null;
}

export interface Indices {
  edificios: EdificioIdx[];
  edificioPorCodigo: Map<string, EdificioIdx>;
  espacios: EspacioIdx[];
  espacioPorCodigo: Map<string, EspacioIdx>;
  personal: PersonalIdx[];
  personalPorCodigo: Map<string, PersonalIdx>;
  carreras: CarreraIdx[];
  carreraPorCodigo: Map<string, CarreraIdx>;
  extras: ExtraIdx[];
  extraPorCodigo: Map<string, ExtraIdx>;
  entidades: Entidad[];
  sinonimos: Map<string, string[]>;
  /** Posición del nodo de la entrada principal (punto de salida ENTRADA), si existe. */
  entrada: { x: number; y: number } | null;
  mapaAncho: number;
  mapaAlto: number;
}

export function construirIndices(c: ContenidoMapa, dim: { ancho: number; alto: number } = { ancho: 1600, alto: 838 }): Indices {
  const edificios: EdificioIdx[] = [...c.edificios]
    .sort((a, b) => a.orden - b.orden)
    .map((e) => {
      const l = limites(e.poligono);
      const [cx, cy] = centroideVertices(e.poligono);
      return {
        ...e,
        minX: l.minX,
        minY: l.minY,
        maxX: l.maxX,
        maxY: l.maxY,
        cx,
        cy,
        orient: areaFirmada(e.poligono) >= 0 ? 1 : -1,
        esRect: esRectangulo(e.poligono),
        tieneInterior: false,
        espacios: [],
      };
    });
  const edificioPorCodigo = new Map(edificios.map((e) => [e.codigo, e]));

  const espaciosOrdenados = [...c.espacios].sort((a, b) => a.orden - b.orden);
  const espacios: EspacioIdx[] = [];
  for (const e of espaciosOrdenados) {
    const ed = edificioPorCodigo.get(e.edificio_codigo);
    if (!ed) continue;
    const idx: EspacioIdx = { ...e, edificio: ed, rect: null, cxm: ed.cx, cym: ed.cy, gente: [] };
    ed.espacios.push(idx);
    espacios.push(idx);
  }
  const espacioPorCodigo = new Map(espacios.map((e) => [e.codigo, e]));

  for (const ed of edificios) {
    ed.tieneInterior = ed.espacios.length > 0 && ed.esRect;
    if (!ed.tieneInterior) continue;
    const rects = distribuirInterior(ed, ed.espacios);
    for (const e of ed.espacios) {
      const r = rects.get(e.codigo) ?? null;
      e.rect = r;
      if (r) {
        e.cxm = (r.x0 + r.x1) / 2;
        e.cym = (r.y0 + r.y1) / 2;
      }
    }
  }

  const carreras: CarreraIdx[] = [...c.carreras]
    .sort((a, b) => a.orden - b.orden)
    .map((k) => {
      const lugares: LugarCarrera[] = [];
      for (const l of c.carrera_lugares.filter((x) => x.carrera_codigo === k.codigo).sort((a, b) => a.orden - b.orden)) {
        const esp = l.espacio_codigo ? espacioPorCodigo.get(l.espacio_codigo) : undefined;
        const ed = l.edificio_codigo ? edificioPorCodigo.get(l.edificio_codigo) : undefined;
        if (esp) lugares.push({ tipo: "espacio", espacio: esp });
        else if (ed) lugares.push({ tipo: "edificio", edificio: ed });
      }
      return { ...k, lugares };
    });
  const carreraPorCodigo = new Map(carreras.map((k) => [k.codigo, k]));

  const personal: PersonalIdx[] = [...c.personal]
    .sort((a, b) => a.orden - b.orden)
    .map((p) => {
      const esp = p.espacio_codigo ? (espacioPorCodigo.get(p.espacio_codigo) ?? null) : null;
      const ed = esp ? esp.edificio : p.edificio_codigo ? (edificioPorCodigo.get(p.edificio_codigo) ?? null) : null;
      const idx: PersonalIdx = { ...p, espacio: esp, edificio: ed, carrera: p.carrera_codigo ? (carreraPorCodigo.get(p.carrera_codigo) ?? null) : null };
      esp?.gente.push(p);
      return idx;
    });
  const personalPorCodigo = new Map(personal.map((p) => [p.codigo, p]));

  const extras: ExtraIdx[] = [...c.extraescolares]
    .sort((a, b) => a.orden - b.orden)
    .map((x) => {
      const esp = x.espacio_codigo ? (espacioPorCodigo.get(x.espacio_codigo) ?? null) : null;
      const ed = esp ? esp.edificio : x.edificio_codigo ? (edificioPorCodigo.get(x.edificio_codigo) ?? null) : null;
      return { ...x, espacio: esp, edificio: ed };
    });
  const extraPorCodigo = new Map(extras.map((x) => [x.codigo, x]));

  const punto = c.puntos_salida.find((p) => p.tipo === "entrada" && p.activo) ?? c.puntos_salida.find((p) => p.codigo === "ENTRADA");
  const nodo = punto ? c.grafo.nodos.find((n) => n.id === punto.nodo_id) : undefined;

  return {
    edificios,
    edificioPorCodigo,
    espacios,
    espacioPorCodigo,
    personal,
    personalPorCodigo,
    carreras,
    carreraPorCodigo,
    extras,
    extraPorCodigo,
    entidades: construirEntidades(c),
    sinonimos: mapaSinonimos(c.sinonimos),
    entrada: nodo ? { x: nodo.x, y: nodo.y } : null,
    mapaAncho: dim.ancho,
    mapaAlto: dim.alto,
  };
}
