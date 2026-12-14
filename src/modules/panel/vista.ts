import { CATEGORIA_COLOR, colorTipo } from "@/modules/config";
import type { EdificioIdx, EspacioIdx, Indices } from "@/modules/datos";
import type { EstadoSeleccion } from "@/modules/escena/seleccion";

/**
 * Modelo de vista del panel de información (Panel.pde). Es puro: el componente React solo lo dibuja.
 * Las etiquetas son claves del espacio de nombres «Panel» de los archivos de i18n.
 */

export type Pose = "senalando" | "aprobando" | "saludando" | "presentando" | "estudiando" | "saltando" | "festejando";

export type AccionPanel =
  | { tipo: "edificio"; codigo: string }
  | { tipo: "espacio"; codigo: string }
  | { tipo: "persona"; codigo: string }
  | { tipo: "carrera"; codigo: string };

export interface FilaNavegable {
  titulo: string;
  detalle: string;
  color: string;
  accion: AccionPanel;
}

export type IdBoton = "llegar" | "interior" | "cerrarInterior" | "recorrido" | "detenerRecorrido";

export type Bloque =
  | { tipo: "parrafo"; texto: string }
  | { tipo: "dato"; etiqueta: string; valor: string }
  | { tipo: "seccion"; etiqueta: string; ejemplo?: boolean }
  | { tipo: "vinetas"; items: string[] }
  | { tipo: "horario"; lineas: string[]; ejemplo: boolean }
  | { tipo: "filas"; filas: FilaNavegable[] }
  | { tipo: "pisos"; pisos: number; actual: number }
  | { tipo: "boton"; id: IdBoton; habilitado: boolean };

export interface PanelVM {
  /** Clave de la etiqueta del tipo (Edificio, Espacio, Administrativo…). */
  tag: string;
  colorTag: string;
  ejemplo: boolean;
  titulo: string;
  subtitulo: string;
  pose: Pose;
  bloques: Bloque[];
}

const plantaTexto = (b: Pick<EdificioIdx, "pisos">, piso: number): string =>
  b.pisos > 1 ? (piso === 1 ? "planta baja" : "planta alta") : "planta baja";

function filaEspacio(e: EspacioIdx): FilaNavegable {
  return { titulo: e.nombre, detalle: e.tipo, color: colorTipo(e.tipo), accion: { tipo: "espacio", codigo: e.codigo } };
}

function botonesInterior(e: EstadoSeleccion, b: EdificioIdx | null): Bloque[] {
  if (!b?.tieneInterior) return [];
  const abierto = e.abierto === b.codigo;
  const bloques: Bloque[] = [{ tipo: "boton", id: abierto ? "cerrarInterior" : "interior", habilitado: true }];
  if (abierto && b.pisos > 1) bloques.push({ tipo: "pisos", pisos: b.pisos, actual: e.pisoVista });
  return bloques;
}

export function construirPanel(e: EstadoSeleccion, idx: Indices, hayTour: boolean): PanelVM | null {
  switch (e.tipo) {
    case "nada":
      return null;

    case "edificio": {
      const b = e.edificio ? idx.edificioPorCodigo.get(e.edificio) : undefined;
      if (!b) return null;
      const bloques: Bloque[] = [{ tipo: "parrafo", texto: b.descripcion }];
      if (b.pisos > 0) bloques.push({ tipo: "dato", etiqueta: "plantas", valor: String(b.pisos) });
      if (b.horario) bloques.push({ tipo: "seccion", etiqueta: "horario", ejemplo: b.ejemplo }, { tipo: "horario", lineas: [b.horario], ejemplo: b.ejemplo });
      bloques.push({ tipo: "boton", id: "llegar", habilitado: false }, ...botonesInterior(e, b));
      if (b.tieneInterior) {
        for (let piso = 1; piso <= Math.max(1, b.pisos); piso++) {
          const lista = b.espacios.filter((x) => x.piso === piso);
          if (lista.length === 0) continue;
          bloques.push({ tipo: "seccion", etiqueta: b.pisos > 1 ? (piso === 1 ? "plantaBaja" : "plantaAlta") : "espacios" });
          bloques.push({ tipo: "filas", filas: lista.map(filaEspacio) });
        }
      }
      return { tag: "edificio", colorTag: CATEGORIA_COLOR.edificio, ejemplo: b.ejemplo, titulo: b.nombre, subtitulo: b.subtitulo, pose: "senalando", bloques };
    }

    case "espacio": {
      const s = e.espacio ? idx.espacioPorCodigo.get(e.espacio) : undefined;
      if (!s) return null;
      const b = s.edificio;
      const bloques: Bloque[] = [{ tipo: "parrafo", texto: s.descripcion }, { tipo: "dato", etiqueta: "tipo", valor: s.tipo }];
      if (s.etiqueta) bloques.push({ tipo: "dato", etiqueta: "clave", valor: s.etiqueta });
      if (s.horario.length > 0) bloques.push({ tipo: "seccion", etiqueta: "horario", ejemplo: s.ejemplo }, { tipo: "horario", lineas: s.horario, ejemplo: s.ejemplo });
      if (s.gente.length > 0) {
        bloques.push({ tipo: "seccion", etiqueta: "personas" });
        bloques.push({ tipo: "filas", filas: s.gente.map((p) => ({ titulo: p.nombre, detalle: p.puesto, color: CATEGORIA_COLOR.administrativo, accion: { tipo: "persona", codigo: p.codigo } as const })) });
      }
      bloques.push({ tipo: "seccion", etiqueta: "ubicacion" });
      bloques.push({ tipo: "filas", filas: [{ titulo: b.nombre, detalle: plantaTexto(b, s.piso), color: CATEGORIA_COLOR.edificio, accion: { tipo: "edificio", codigo: b.codigo } }] });
      bloques.push({ tipo: "boton", id: "llegar", habilitado: false }, ...botonesInterior(e, b));
      return { tag: "espacio", colorTag: colorTipo(s.tipo), ejemplo: s.ejemplo, titulo: s.nombre, subtitulo: `${b.nombre} · ${plantaTexto(b, s.piso)}`, pose: "aprobando", bloques };
    }

    case "persona": {
      const p = e.persona ? idx.personalPorCodigo.get(e.persona) : undefined;
      if (!p) return null;
      const bloques: Bloque[] = [];
      if (p.puesto) bloques.push({ tipo: "dato", etiqueta: "puesto", valor: p.puesto });
      if (p.titular) bloques.push({ tipo: "dato", etiqueta: "titular", valor: p.titular });
      if (p.area) bloques.push({ tipo: "dato", etiqueta: "area", valor: p.area });
      if (p.descripcion) bloques.push({ tipo: "parrafo", texto: p.descripcion });
      if (p.horario) bloques.push({ tipo: "seccion", etiqueta: "horario", ejemplo: p.ejemplo }, { tipo: "horario", lineas: [p.horario], ejemplo: p.ejemplo });
      if (p.espacio) {
        bloques.push({ tipo: "seccion", etiqueta: "ubicacion" }, { tipo: "filas", filas: [{ ...filaEspacio(p.espacio), detalle: `${p.espacio.edificio.nombre} · ${plantaTexto(p.espacio.edificio, p.espacio.piso)}` }] });
      } else if (p.edificio) {
        bloques.push({ tipo: "seccion", etiqueta: "ubicacion" }, { tipo: "filas", filas: [{ titulo: p.edificio.nombre, detalle: p.edificio.subtitulo, color: CATEGORIA_COLOR.edificio, accion: { tipo: "edificio", codigo: p.edificio.codigo } }] });
      }
      if (p.carrera) {
        bloques.push({ tipo: "seccion", etiqueta: "carrera" }, { tipo: "filas", filas: [{ titulo: p.carrera.nombre, detalle: p.carrera.siglas, color: p.carrera.color, accion: { tipo: "carrera", codigo: p.carrera.codigo } }] });
      }
      bloques.push({ tipo: "boton", id: "llegar", habilitado: false });
      const profesor = p.categoria === "Profesor";
      return {
        tag: profesor ? "profesor" : "administrativo",
        colorTag: profesor ? CATEGORIA_COLOR.profesor : CATEGORIA_COLOR.administrativo,
        ejemplo: p.ejemplo, titulo: p.nombre, subtitulo: p.area, pose: "saludando", bloques,
      };
    }

    case "carrera": {
      const k = e.carrera ? idx.carreraPorCodigo.get(e.carrera) : undefined;
      if (!k) return null;
      const bloques: Bloque[] = [{ tipo: "parrafo", texto: k.descripcion }];
      if (k.perfil.length > 0) bloques.push({ tipo: "seccion", etiqueta: "perfil" }, { tipo: "vinetas", items: k.perfil });
      if (k.datos.length > 0) bloques.push({ tipo: "seccion", etiqueta: "datos" }, { tipo: "vinetas", items: k.datos });
      if (k.escaparate && k.logros.length > 0) bloques.push({ tipo: "seccion", etiqueta: "logros" }, { tipo: "vinetas", items: k.logros });
      if (k.lugares.length > 0) {
        bloques.push({ tipo: "seccion", etiqueta: "lugares" });
        bloques.push({
          tipo: "filas",
          filas: k.lugares.map((l) =>
            l.tipo === "espacio"
              ? { ...filaEspacio(l.espacio), detalle: l.espacio.edificio.nombre }
              : { titulo: l.edificio.nombre, detalle: l.edificio.subtitulo, color: CATEGORIA_COLOR.edificio, accion: { tipo: "edificio", codigo: l.edificio.codigo } as const },
          ),
        });
      }
      if (k.escaparate && k.lugares.length > 0) bloques.push({ tipo: "boton", id: hayTour ? "detenerRecorrido" : "recorrido", habilitado: true });
      return { tag: "carrera", colorTag: k.color, ejemplo: k.ejemplo, titulo: k.nombre, subtitulo: `${k.siglas} · carrera de ingeniería`, pose: k.escaparate ? "presentando" : "estudiando", bloques };
    }

    case "extra": {
      const x = e.extra ? idx.extraPorCodigo.get(e.extra) : undefined;
      if (!x) return null;
      const bloques: Bloque[] = [{ tipo: "parrafo", texto: x.descripcion }];
      if (x.instructor) bloques.push({ tipo: "dato", etiqueta: "instructor", valor: x.instructor });
      if (x.horario) bloques.push({ tipo: "seccion", etiqueta: "horario", ejemplo: x.ejemplo }, { tipo: "horario", lineas: [x.horario], ejemplo: x.ejemplo });
      if (x.espacio) {
        bloques.push({ tipo: "seccion", etiqueta: "lugar" }, { tipo: "filas", filas: [{ ...filaEspacio(x.espacio), detalle: x.espacio.edificio.nombre }] });
      } else if (x.edificio) {
        bloques.push({ tipo: "seccion", etiqueta: "lugar" }, { tipo: "filas", filas: [{ titulo: x.edificio.nombre, detalle: x.edificio.subtitulo, color: CATEGORIA_COLOR.edificio, accion: { tipo: "edificio", codigo: x.edificio.codigo } }] });
      }
      bloques.push({ tipo: "boton", id: "llegar", habilitado: false });
      return { tag: "extraescolar", colorTag: CATEGORIA_COLOR.extraescolar, ejemplo: x.ejemplo, titulo: x.nombre, subtitulo: x.edificio?.nombre ?? "", pose: "saltando", bloques };
    }
  }
}
