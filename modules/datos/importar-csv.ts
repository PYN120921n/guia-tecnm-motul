import { ENTRADA_REF } from "@/modules/config";
import { MISION_LEMA, MISION_PALABRAS, MISION_TXT, VISION_LEMA, VISION_PALABRAS, VISION_TXT } from "@/modules/mision/textos-base";
import { ALTO_ZONA_MAX } from "@/modules/config";
import { ErrorCsv, lineas, pares, parsearCsv, type Fila } from "./csv";
import {
  CATEGORIAS_PERSONAL,
  TIPOS_NODO,
  type Arbol,
  type Arista,
  type Carrera,
  type CarreraLugar,
  type ContenidoMapa,
  type Edificio,
  type Espacio,
  type Extraescolar,
  type Nodo,
  type Personal,
  type PuntoSalida,
  type Texto,
  type TipoNodo,
} from "./esquemas";
import type { Hallazgo } from "./hallazgos";
import { SINONIMOS_BASE } from "./sinonimos-base";

/**
 * Importa los CSV originales (data/*.csv de ITSM_Guia3D) al modelo del sistema nuevo.
 * Función pura: recibe el TEXTO de los archivos y un generador de ids (determinista en el
 * seed, aleatorio en el importador del admin). No toca disco ni red.
 */

export interface FuentesCsv {
  edificios: string;
  aulas: string;
  personal: string;
  carreras: string;
  extraescolares: string;
  grafo_nodos: string;
  grafo_aristas: string;
  arboles: string;
  acerca: string;
}

export interface OpcionesImportacion {
  /** Devuelve un uuid para la clave dada (p. ej. "nodo:12"). Debe ser estable si se quiere un seed idempotente. */
  generarId: (clave: string) => string;
}

export interface ResultadoImportacion {
  contenido: ContenidoMapa;
  hallazgos: Hallazgo[];
}

const COLUMNAS = {
  edificios: ["id", "nombre", "subtitulo", "tipo", "pisos", "alto", "color", "poligono", "puerta", "descripcion", "horario", "ejemplo"],
  aulas: ["id", "edificio", "piso", "nombre", "etiqueta", "tipo", "ancho", "descripcion", "horario", "ejemplo"],
  personal: ["id", "nombre", "titular", "categoria", "puesto", "area", "ubicacion", "carrera", "horario", "descripcion", "ejemplo"],
  carreras: ["id", "nombre", "siglas", "color", "descripcion", "perfil", "espacios", "datos", "logros", "escaparate"],
  extraescolares: ["id", "nombre", "lugar", "horario", "instructor", "descripcion", "ejemplo"],
  grafo_nodos: ["id", "x", "y", "tipo", "ref"],
  grafo_aristas: ["a", "b"],
  arboles: ["x", "y", "r", "tono"],
} as const;

function num(f: Fila, col: string, archivo: string, fila: number): number {
  const crudo = f[col] ?? "";
  const v = Number(crudo);
  if (crudo === "" || !Number.isFinite(v)) {
    throw new ErrorCsv(archivo, `"${col}" no es un número: "${crudo}"`, fila);
  }
  return v;
}

function entero(f: Fila, col: string, archivo: string, fila: number): number {
  const v = num(f, col, archivo, fila);
  if (!Number.isInteger(v)) throw new ErrorCsv(archivo, `"${col}" debe ser entero: "${f[col]}"`, fila);
  return v;
}

const txt = (f: Fila, col: string): string => f[col] ?? "";
const esUno = (f: Fila, col: string): boolean => (f[col] ?? "") === "1";

export function importarContenidoDesdeCsv(fuentes: FuentesCsv, opciones: OpcionesImportacion): ResultadoImportacion {
  const hallazgos: Hallazgo[] = [];
  const err = (codigo: string, mensaje: string, tabla: string, ref?: string) =>
    hallazgos.push({ severidad: "error", codigo, mensaje, tabla, ...(ref ? { ref } : {}) });

  // ── edificios ────────────────────────────────────────────────────────────
  const filasEd = parsearCsv(fuentes.edificios, "edificios.csv", COLUMNAS.edificios);
  const edificios: Edificio[] = filasEd.map((f, i) => {
    const fila = i + 2;
    const alto = num(f, "alto", "edificios.csv", fila);
    const puerta = pares(txt(f, "puerta"), "edificios.csv", fila);
    if (puerta.length !== 1) throw new ErrorCsv("edificios.csv", `"puerta" debe tener un solo par "x y"`, fila);
    return {
      codigo: txt(f, "id"),
      nombre: txt(f, "nombre"),
      subtitulo: txt(f, "subtitulo"),
      tipo: txt(f, "tipo"),
      descripcion: txt(f, "descripcion"),
      horario: txt(f, "horario"),
      pisos: entero(f, "pisos", "edificios.csv", fila),
      alto,
      color: txt(f, "color").toUpperCase(),
      poligono: pares(txt(f, "poligono"), "edificios.csv", fila),
      puerta_x: puerta[0]![0],
      puerta_y: puerta[0]![1],
      es_zona: alto <= ALTO_ZONA_MAX,
      fotos: [],
      orden: i,
      ejemplo: esUno(f, "ejemplo"),
    };
  });
  const codigosEd = new Set(edificios.map((e) => e.codigo));

  // ── espacios (aulas.csv) ─────────────────────────────────────────────────
  const filasAu = parsearCsv(fuentes.aulas, "aulas.csv", COLUMNAS.aulas);
  const espacios: Espacio[] = filasAu.map((f, i) => {
    const fila = i + 2;
    const edificio = txt(f, "edificio");
    if (!codigosEd.has(edificio)) {
      err("ref_inexistente", `El espacio ${txt(f, "id")} apunta a un edificio inexistente: "${edificio}"`, "espacios", txt(f, "id"));
    }
    return {
      codigo: txt(f, "id"),
      edificio_codigo: edificio,
      piso: entero(f, "piso", "aulas.csv", fila),
      nombre: txt(f, "nombre"),
      etiqueta: txt(f, "etiqueta"),
      tipo: txt(f, "tipo"),
      ancho: num(f, "ancho", "aulas.csv", fila),
      descripcion: txt(f, "descripcion"),
      horario: lineas(txt(f, "horario")),
      poligono: null,
      fotos: [],
      orden: i,
      ejemplo: esUno(f, "ejemplo"),
    };
  });
  const codigosEsp = new Set(espacios.map((e) => e.codigo));

  // ── carreras (antes que el personal, que las referencia) ─────────────────
  const filasCa = parsearCsv(fuentes.carreras, "carreras.csv", COLUMNAS.carreras);
  const carreras: Carrera[] = [];
  const carreraLugares: CarreraLugar[] = [];
  filasCa.forEach((f, i) => {
    const codigo = txt(f, "id");
    carreras.push({
      codigo,
      nombre: txt(f, "nombre"),
      siglas: txt(f, "siglas"),
      color: txt(f, "color").toUpperCase(),
      descripcion: txt(f, "descripcion"),
      perfil: lineas(txt(f, "perfil")),
      datos: lineas(txt(f, "datos")),
      logros: lineas(txt(f, "logros")),
      escaparate: esUno(f, "escaparate"),
      fotos: [],
      orden: i,
      ejemplo: false,
    });
    let orden = 0;
    for (const id of txt(f, "espacios").split(";").map((s) => s.trim()).filter(Boolean)) {
      if (codigosEsp.has(id)) carreraLugares.push({ carrera_codigo: codigo, orden: orden++, espacio_codigo: id, edificio_codigo: null });
      else if (codigosEd.has(id)) carreraLugares.push({ carrera_codigo: codigo, orden: orden++, espacio_codigo: null, edificio_codigo: id });
      else err("ref_inexistente", `La carrera ${codigo} menciona un lugar inexistente: "${id}"`, "carrera_lugares", codigo);
    }
  });
  const codigosCarrera = new Set(carreras.map((c) => c.codigo));

  // ── personal ─────────────────────────────────────────────────────────────
  const filasPe = parsearCsv(fuentes.personal, "personal.csv", COLUMNAS.personal);
  const personal: Personal[] = filasPe.map((f, i) => {
    const fila = i + 2;
    const codigo = txt(f, "id");
    const categoria = txt(f, "categoria");
    if (!(CATEGORIAS_PERSONAL as readonly string[]).includes(categoria)) {
      throw new ErrorCsv("personal.csv", `categoría desconocida: "${categoria}"`, fila);
    }
    const ubic = txt(f, "ubicacion");
    const carrera = txt(f, "carrera");
    if (ubic !== "" && !codigosEsp.has(ubic) && !codigosEd.has(ubic)) {
      err("ref_inexistente", `${codigo}: la ubicación "${ubic}" no existe`, "personal", codigo);
    }
    if (carrera !== "" && !codigosCarrera.has(carrera)) {
      err("ref_inexistente", `${codigo}: la carrera "${carrera}" no existe`, "personal", codigo);
    }
    return {
      codigo,
      nombre: txt(f, "nombre"),
      titular: txt(f, "titular"),
      categoria: categoria as Personal["categoria"],
      puesto: txt(f, "puesto"),
      area: txt(f, "area"),
      espacio_codigo: codigosEsp.has(ubic) ? ubic : null,
      edificio_codigo: !codigosEsp.has(ubic) && codigosEd.has(ubic) ? ubic : null,
      carrera_codigo: codigosCarrera.has(carrera) ? carrera : null,
      horario: txt(f, "horario"),
      descripcion: txt(f, "descripcion"),
      fotos: [],
      orden: i,
      ejemplo: esUno(f, "ejemplo"),
    };
  });

  // ── extraescolares ───────────────────────────────────────────────────────
  const filasEx = parsearCsv(fuentes.extraescolares, "extraescolares.csv", COLUMNAS.extraescolares);
  const extraescolares: Extraescolar[] = filasEx.map((f, i) => {
    const codigo = txt(f, "id");
    const lugar = txt(f, "lugar");
    if (lugar !== "" && !codigosEsp.has(lugar) && !codigosEd.has(lugar)) {
      err("ref_inexistente", `${codigo}: el lugar "${lugar}" no existe`, "extraescolares", codigo);
    }
    return {
      codigo,
      nombre: txt(f, "nombre"),
      espacio_codigo: codigosEsp.has(lugar) ? lugar : null,
      edificio_codigo: !codigosEsp.has(lugar) && codigosEd.has(lugar) ? lugar : null,
      horario: txt(f, "horario"),
      instructor: txt(f, "instructor"),
      descripcion: txt(f, "descripcion"),
      fotos: [],
      orden: i,
      ejemplo: esUno(f, "ejemplo"),
    };
  });

  // ── grafo de caminos ─────────────────────────────────────────────────────
  const filasNo = parsearCsv(fuentes.grafo_nodos, "grafo_nodos.csv", COLUMNAS.grafo_nodos);
  const idNodo = new Map<number, string>();
  const nodos: Nodo[] = filasNo.map((f, i) => {
    const fila = i + 2;
    const n = entero(f, "id", "grafo_nodos.csv", fila);
    const tipo = txt(f, "tipo");
    if (!(TIPOS_NODO as readonly string[]).includes(tipo)) {
      throw new ErrorCsv("grafo_nodos.csv", `tipo de nodo desconocido: "${tipo}"`, fila);
    }
    const ref = txt(f, "ref");
    const id = opciones.generarId(`nodo:${n}`);
    idNodo.set(n, id);
    let edificio: string | null = null;
    if (tipo === "puerta") edificio = ref || null;
    else if (tipo === "acceso") edificio = ref.replace(/^acc_/, "") || null;
    return {
      id,
      x: num(f, "x", "grafo_nodos.csv", fila),
      y: num(f, "y", "grafo_nodos.csv", fila),
      piso: 1,
      tipo: tipo as TipoNodo,
      edificio_codigo: edificio,
      etiqueta: ref,
      ejemplo: false,
    };
  });
  const porId = new Map(nodos.map((n) => [n.id, n]));

  const filasAr = parsearCsv(fuentes.grafo_aristas, "grafo_aristas.csv", COLUMNAS.grafo_aristas);
  const aristas: Arista[] = [];
  filasAr.forEach((f, i) => {
    const fila = i + 2;
    const a = idNodo.get(entero(f, "a", "grafo_aristas.csv", fila));
    const b = idNodo.get(entero(f, "b", "grafo_aristas.csv", fila));
    if (!a || !b) {
      err("ref_inexistente", `Arista ${fila}: extremo inexistente (${f["a"]} - ${f["b"]})`, "grafo_aristas", String(fila));
      return;
    }
    const na = porId.get(a)!;
    const nb = porId.get(b)!;
    aristas.push({
      id: opciones.generarId(`arista:${f["a"]}-${f["b"]}`),
      a,
      b,
      costo: Math.hypot(na.x - nb.x, na.y - nb.y),
      accesible: true,
      techada: false,
    });
  });

  // ── árboles ──────────────────────────────────────────────────────────────
  const filasTr = parsearCsv(fuentes.arboles, "arboles.csv", COLUMNAS.arboles);
  const arboles: Arbol[] = filasTr.map((f, i) => ({
    id: opciones.generarId(`arbol:${i}`),
    x: num(f, "x", "arboles.csv", i + 2),
    y: num(f, "y", "arboles.csv", i + 2),
    r: num(f, "r", "arboles.csv", i + 2),
    tono: num(f, "tono", "arboles.csv", i + 2),
  }));

  // ── puntos de salida: la entrada principal (el resto lo crea el admin) ──
  const puntosSalida: PuntoSalida[] = [];
  const entradas = nodos.filter((n) => n.tipo === "entrada");
  if (entradas.length === 0) {
    err("sin_entrada", `Falta el nodo de la entrada principal (tipo "entrada", ref "${ENTRADA_REF}")`, "grafo_nodos");
  } else {
    if (entradas.length > 1) {
      hallazgos.push({ severidad: "aviso", codigo: "varias_entradas", mensaje: "Hay más de un nodo tipo entrada; se usa el primero", tabla: "grafo_nodos" });
    }
    puntosSalida.push({
      codigo: ENTRADA_REF,
      nombre: "Entrada principal",
      descripcion: "Acceso sur del campus. Punto de partida por defecto en la web.",
      tipo: "entrada",
      nodo_id: entradas[0]!.id,
      orientacion: 0, // supuesto: quien entra por el acceso sur mira hacia el norte (ver docs/SUPUESTOS.md)
      piso: 1,
      activo: true,
      orden: 0,
      ejemplo: false,
    });
  }

  // ── textos institucionales ───────────────────────────────────────────────
  const lineasAcerca = fuentes.acerca
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  const t = (clave: string, valor: unknown, ejemplo: boolean): Texto => ({ clave, idioma: "es", valor, ejemplo });
  const textos: Texto[] = [
    t("inst.acerca", lineasAcerca, false),
    t("inst.mision", MISION_TXT, true),
    t("inst.mision_lema", MISION_LEMA, true),
    t("inst.mision_palabras", [...MISION_PALABRAS], true),
    t("inst.vision", VISION_TXT, true),
    t("inst.vision_lema", VISION_LEMA, true),
    t("inst.vision_palabras", [...VISION_PALABRAS], true),
  ];

  const contenido: ContenidoMapa = {
    edificios,
    espacios,
    carreras,
    carrera_lugares: carreraLugares,
    personal,
    extraescolares,
    sinonimos: SINONIMOS_BASE.map(([termino, alternativa]) => ({ termino, alternativa, ejemplo: false })),
    textos,
    grafo: { nodos, aristas },
    puntos_salida: puntosSalida,
    pois: [],
    planos: [],
    arboles,
  };

  return { contenido, hallazgos };
}
