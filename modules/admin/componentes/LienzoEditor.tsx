"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { puntoMasCercanoEnBorde } from "@/modules/datos";
import type { Candidato } from "../croquis";
import { dibujar, type Borrador, type Vista } from "../dibujo";
import {
  agregarArbol, agregarNodo, arbolesEnCirculo, borrarArboles, conectar, crearEdificio, fijarEntrada, fijarPuerta, moverArbol, moverEdificio, moverNodo,
  reemplazarPoligono,
} from "../edicion";
import { ajustarPunto, golpear } from "../golpe";
import { presetPorId } from "../presets";
import { useEditor, type Herramienta } from "../store";

type P = [number, number];

type Gesto =
  | { tipo: "pan"; x: number; y: number }
  | { tipo: "vertice"; codigo: string; i: number; movido: boolean }
  | { tipo: "mover"; codigo: string; ultimo: P; movido: boolean }
  | { tipo: "nodo"; id: string; movido: boolean }
  | { tipo: "arbol"; id: string; movido: boolean }
  | { tipo: "rect"; a: P }
  | { tipo: "pintar"; ultimo: P }
  | { tipo: "borrar" };

export interface LienzoProps {
  imagenCroquis: HTMLImageElement | null;
  candidatos: readonly Candidato[];
  /** Unidades del mapa por píxel de la imagen analizada (para pintar los candidatos). */
  escalaAnalisis: number;
  radioArbol: number;
  onVarita: (p: P) => void;
  onMedida: (unidades: number) => void;
  onAviso: (texto: string) => void;
  /** El editor recibe aquí la función para encuadrar el mapa en pantalla. */
  encuadrarRef: MutableRefObject<(() => void) | null>;
}

const CURSOR: Record<Herramienta, string> = {
  seleccionar: "default",
  rectangulo: "crosshair",
  poligono: "crosshair",
  varita: "crosshair",
  arbol: "crosshair",
  borrar_arboles: "crosshair",
  camino: "crosshair",
  puerta: "crosshair",
  entrada: "crosshair",
  medir: "crosshair",
};

const esCampo = (el: EventTarget | null): boolean => {
  const e = el as HTMLElement | null;
  return !!e && (e.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(e.tagName));
};

/** Plano 2D del administrador: mover y editar formas, dibujar edificios, caminos, árboles, puertas y la entrada. */
export function LienzoEditor(props: LienzoProps) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const estado = useRef<HTMLSpanElement>(null);
  const vista = useRef<Vista>({ x: 20, y: 20, k: 0.6 });
  const tam = useRef({ w: 800, h: 600, dpr: 1 });
  const gesto = useRef<Gesto | null>(null);
  const borrador = useRef<Borrador>({ puntos: [], cursor: null, rect: null, nodoPrevio: null });
  const cursorMapa = useRef<P | null>(null);
  const espacio = useRef(false);
  const pendiente = useRef(0);
  const ajustado = useRef(false);
  const propsRef = useRef(props);

  useEffect(() => {
    propsRef.current = props;
  });

  useEffect(() => {
    const cv = lienzo.current;
    const contenedor = caja.current;
    if (!cv || !contenedor) return;
    const ctx = cv.getContext("2d")!;

    const pintar = () => {
      pendiente.current = 0;
      const st = useEditor.getState();
      if (!st.doc) return;
      const pr = propsRef.current;
      const { w, h, dpr } = tam.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dibujar(ctx, {
        doc: st.doc,
        vista: vista.current,
        ancho: w,
        alto: h,
        seleccion: st.seleccion,
        herramienta: st.herramienta,
        croquis: st.croquis && pr.imagenCroquis ? { img: pr.imagenCroquis, opacidad: st.croquis.opacidad, visible: st.croquis.visible } : null,
        borrador: borrador.current,
        candidatos: pr.candidatos,
        escalaAnalisis: pr.escalaAnalisis,
        rejilla: st.rejilla,
        cursor: cursorMapa.current,
        radioArbol: pr.radioArbol,
      });
    };
    const pedir = () => {
      if (!pendiente.current) pendiente.current = requestAnimationFrame(pintar);
    };

    const encuadrar = () => {
      const doc = useEditor.getState().doc;
      if (!doc) return;
      const { w, h } = tam.current;
      const k = Math.max(0.05, Math.min((w - 40) / doc.campus.mapa_ancho, (h - 40) / doc.campus.mapa_alto));
      vista.current = { k, x: (w - doc.campus.mapa_ancho * k) / 2, y: (h - doc.campus.mapa_alto * k) / 2 };
      pedir();
    };
    propsRef.current.encuadrarRef.current = encuadrar;

    const medir = () => {
      const r = contenedor.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      tam.current = { w: Math.max(1, r.width), h: Math.max(1, r.height), dpr };
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
      if (!ajustado.current && r.width > 50) {
        ajustado.current = true;
        encuadrar();
      }
      pedir();
    };
    const observador = new ResizeObserver(medir);
    observador.observe(contenedor);
    medir();
    const desuscribir = useEditor.subscribe(pedir);

    // ── utilidades de coordenadas ──
    const aMapa = (e: { clientX: number; clientY: number }): P => {
      const r = cv.getBoundingClientRect();
      return [(e.clientX - r.left - vista.current.x) / vista.current.k, (e.clientY - r.top - vista.current.y) / vista.current.k];
    };
    const radio = () => 9 / vista.current.k;
    const paso = (): number | null => (useEditor.getState().rejilla ? (vista.current.k >= 1.2 ? 5 : vista.current.k >= 0.5 ? 10 : 20) : null);
    const aviso = (t: string) => propsRef.current.onAviso(t);

    const cerrarPoligono = () => {
      const st = useEditor.getState();
      const b = borrador.current;
      if (!st.doc || b.puntos.length < 3) return;
      const r = crearEdificio(st.doc, presetPorId(st.presetId), b.puntos);
      st.aplicar(() => r.doc);
      st.seleccionar({ tipo: "edificio", codigo: r.codigo });
      borrador.current = { puntos: [], cursor: null, rect: null, nodoPrevio: null };
      pedir();
    };

    const reiniciarBorrador = () => {
      borrador.current = { puntos: [], cursor: null, rect: null, nodoPrevio: null };
      pedir();
    };

    // ── puntero ──
    const abajo = (e: PointerEvent) => {
      cv.focus();
      try {
        cv.setPointerCapture(e.pointerId);
      } catch {
        // punteros sintéticos
      }
      const st = useEditor.getState();
      const doc = st.doc;
      if (!doc) return;
      if (e.button === 1 || e.button === 2 || (e.button === 0 && espacio.current)) {
        gesto.current = { tipo: "pan", x: e.clientX, y: e.clientY };
        return;
      }
      if (e.button !== 0) return;
      const p = aMapa(e);
      const q = ajustarPunto(doc, p, radio(), paso());

      switch (st.herramienta) {
        case "seleccionar": {
          const g = golpear(doc, st.seleccion, p, radio());
          if (!g) {
            st.seleccionar({ tipo: "ninguna" });
            gesto.current = { tipo: "pan", x: e.clientX, y: e.clientY };
          } else if (g.tipo === "vertice") {
            gesto.current = { tipo: "vertice", codigo: g.codigo, i: g.i, movido: false };
          } else if (g.tipo === "medio") {
            const ed = doc.edificios.find((x) => x.codigo === g.codigo);
            if (ed) {
              const a = ed.poligono[g.i]!;
              const b = ed.poligono[(g.i + 1) % ed.poligono.length]!;
              const nuevo: P[] = [...ed.poligono.slice(0, g.i + 1).map(([x, y]): P => [x, y]), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ...ed.poligono.slice(g.i + 1).map(([x, y]): P => [x, y])];
              st.aplicar((d) => reemplazarPoligono(d, g.codigo, nuevo));
              gesto.current = { tipo: "vertice", codigo: g.codigo, i: g.i + 1, movido: true };
            }
          } else if (g.tipo === "nodo") {
            st.seleccionar({ tipo: "nodo", id: g.id });
            const nodo = doc.grafo.nodos.find((n) => n.id === g.id);
            if (nodo && nodo.tipo !== "puerta") gesto.current = { tipo: "nodo", id: g.id, movido: false };
          } else if (g.tipo === "arbol") {
            st.seleccionar({ tipo: "arbol", id: g.id });
            gesto.current = { tipo: "arbol", id: g.id, movido: false };
          } else {
            st.seleccionar({ tipo: "edificio", codigo: g.codigo });
            gesto.current = { tipo: "mover", codigo: g.codigo, ultimo: p, movido: false };
          }
          break;
        }
        case "rectangulo":
          gesto.current = { tipo: "rect", a: q };
          borrador.current = { ...borrador.current, rect: { a: q, b: q } };
          break;
        case "poligono": {
          const b = borrador.current;
          const primero = b.puntos[0];
          if (primero && b.puntos.length >= 3 && Math.hypot(primero[0] - p[0], primero[1] - p[1]) <= radio() * 1.3) cerrarPoligono();
          else borrador.current = { ...b, puntos: [...b.puntos, q], cursor: q };
          break;
        }
        case "varita":
          propsRef.current.onVarita(p);
          break;
        case "arbol": {
          st.punto();
          st.ajustar((d) => agregarArbol(d, p[0], p[1], propsRef.current.radioArbol).doc);
          gesto.current = { tipo: "pintar", ultimo: p };
          break;
        }
        case "borrar_arboles": {
          st.punto();
          st.ajustar((d) => borrarArboles(d, new Set(arbolesEnCirculo(d, p[0], p[1], propsRef.current.radioArbol * 1.6))));
          gesto.current = { tipo: "borrar" };
          break;
        }
        case "camino": {
          const existente = doc.grafo.nodos.find((n) => Math.hypot(n.x - p[0], n.y - p[1]) <= radio());
          let d = doc;
          let id: string;
          if (existente) id = existente.id;
          else {
            const r = agregarNodo(d, q[0], q[1], "camino");
            d = r.doc;
            id = r.id;
          }
          const previo = borrador.current.nodoPrevio;
          if (previo && previo !== id) d = conectar(d, previo, id);
          if (d !== doc) st.aplicar(() => d);
          borrador.current = { ...borrador.current, nodoPrevio: id, cursor: q };
          break;
        }
        case "puerta": {
          const g = golpear(doc, { tipo: "ninguna" }, p, radio());
          let codigo = g?.tipo === "edificio" ? g.codigo : null;
          if (!codigo) {
            let dm = 40;
            for (const ed of doc.edificios) {
              const c = puntoMasCercanoEnBorde(p, ed.poligono);
              if (c.distancia < dm) {
                dm = c.distancia;
                codigo = ed.codigo;
              }
            }
          }
          if (codigo) {
            const cod = codigo;
            st.aplicar((d) => fijarPuerta(d, cod, p));
            st.seleccionar({ tipo: "edificio", codigo: cod });
          } else aviso("Toca sobre un edificio o cerca de su borde para poner la puerta.");
          break;
        }
        case "entrada":
          st.aplicar((d) => fijarEntrada(d, q[0], q[1]).doc);
          break;
        case "medir": {
          const b = borrador.current;
          if (b.puntos.length >= 1) {
            const a = b.puntos[0]!;
            propsRef.current.onMedida(Math.hypot(q[0] - a[0], q[1] - a[1]));
            reiniciarBorrador();
          } else borrador.current = { ...b, puntos: [q], cursor: q };
          break;
        }
      }
      pedir();
    };

    const mover = (e: PointerEvent) => {
      const st = useEditor.getState();
      const doc = st.doc;
      const p = aMapa(e);
      cursorMapa.current = p;
      if (estado.current) estado.current.textContent = `x ${Math.round(p[0])} · y ${Math.round(p[1])} · ${Math.round(vista.current.k * 100)} %`;
      const g = gesto.current;
      if (!doc) return;
      if (!g) {
        const t = st.herramienta;
        if (t === "poligono" || t === "camino" || t === "medir") borrador.current = { ...borrador.current, cursor: ajustarPunto(doc, p, radio(), paso()) };
        cv.style.cursor = espacio.current ? "grab" : CURSOR[t];
        pedir();
        return;
      }
      switch (g.tipo) {
        case "pan":
          vista.current = { ...vista.current, x: vista.current.x + (e.clientX - g.x), y: vista.current.y + (e.clientY - g.y) };
          g.x = e.clientX;
          g.y = e.clientY;
          break;
        case "vertice": {
          if (!g.movido) {
            st.punto();
            g.movido = true;
          }
          const q = ajustarPunto(doc, p, radio(), paso());
          st.ajustar((d) => {
            const ed = d.edificios.find((x) => x.codigo === g.codigo);
            return ed ? reemplazarPoligono(d, g.codigo, ed.poligono.map((v, k): P => (k === g.i ? q : [v[0], v[1]]))) : d;
          });
          break;
        }
        case "mover": {
          if (!g.movido) {
            st.punto();
            g.movido = true;
          }
          const dx = p[0] - g.ultimo[0];
          const dy = p[1] - g.ultimo[1];
          g.ultimo = p;
          st.ajustar((d) => moverEdificio(d, g.codigo, dx, dy));
          break;
        }
        case "nodo": {
          if (!g.movido) {
            st.punto();
            g.movido = true;
          }
          const q = ajustarPunto(doc, p, radio(), paso());
          st.ajustar((d) => moverNodo(d, g.id, q[0], q[1]));
          break;
        }
        case "arbol":
          if (!g.movido) {
            st.punto();
            g.movido = true;
          }
          st.ajustar((d) => moverArbol(d, g.id, p[0], p[1]));
          break;
        case "rect": {
          const q = ajustarPunto(doc, p, radio(), paso());
          const a = g.a;
          const b: P = e.shiftKey ? [a[0] + Math.sign(q[0] - a[0] || 1) * Math.max(Math.abs(q[0] - a[0]), Math.abs(q[1] - a[1])), a[1] + Math.sign(q[1] - a[1] || 1) * Math.max(Math.abs(q[0] - a[0]), Math.abs(q[1] - a[1]))] : q;
          borrador.current = { ...borrador.current, rect: { a, b } };
          break;
        }
        case "pintar": {
          const sep = propsRef.current.radioArbol * 1.5;
          if (Math.hypot(p[0] - g.ultimo[0], p[1] - g.ultimo[1]) >= sep) {
            g.ultimo = p;
            st.ajustar((d) => agregarArbol(d, p[0] + (Math.random() - 0.5) * sep * 0.4, p[1] + (Math.random() - 0.5) * sep * 0.4, propsRef.current.radioArbol).doc);
          }
          break;
        }
        case "borrar":
          st.ajustar((d) => borrarArboles(d, new Set(arbolesEnCirculo(d, p[0], p[1], propsRef.current.radioArbol * 1.6))));
          break;
      }
      pedir();
    };

    const arriba = (e: PointerEvent) => {
      const g = gesto.current;
      gesto.current = null;
      try {
        cv.releasePointerCapture(e.pointerId);
      } catch {
        // ya liberado
      }
      if (g?.tipo === "rect") {
        const st = useEditor.getState();
        const r = borrador.current.rect;
        borrador.current = { ...borrador.current, rect: null };
        if (st.doc && r) {
          const x0 = Math.min(r.a[0], r.b[0]);
          const x1 = Math.max(r.a[0], r.b[0]);
          const y0 = Math.min(r.a[1], r.b[1]);
          const y1 = Math.max(r.a[1], r.b[1]);
          if (x1 - x0 >= 6 && y1 - y0 >= 6) {
            const creado = crearEdificio(st.doc, presetPorId(st.presetId), [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
            st.aplicar(() => creado.doc);
            st.seleccionar({ tipo: "edificio", codigo: creado.codigo });
          }
        }
      }
      pedir();
    };

    const doble = () => {
      const t = useEditor.getState().herramienta;
      if (t === "poligono") {
        const b = borrador.current;
        const n = b.puntos.length;
        if (n >= 2 && Math.hypot(b.puntos[n - 1]![0] - b.puntos[n - 2]![0], b.puntos[n - 1]![1] - b.puntos[n - 2]![1]) < 1) borrador.current = { ...b, puntos: b.puntos.slice(0, -1) };
        cerrarPoligono();
      } else if (t === "camino") reiniciarBorrador();
    };

    const rueda = (e: WheelEvent) => {
      e.preventDefault();
      const v = vista.current;
      const f = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015));
      const k = Math.min(10, Math.max(0.05, v.k * f));
      const r = cv.getBoundingClientRect();
      const sx = e.clientX - r.left;
      const sy = e.clientY - r.top;
      vista.current = { k, x: sx - ((sx - v.x) / v.k) * k, y: sy - ((sy - v.y) / v.k) * k };
      pedir();
    };

    const sinMenu = (e: Event) => e.preventDefault();

    // ── teclado ──
    const teclaAbajo = (e: KeyboardEvent) => {
      if (esCampo(e.target)) return;
      const st = useEditor.getState();
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (e.key === " ") {
        if (!espacio.current) {
          espacio.current = true;
          cv.style.cursor = "grab";
        }
        e.preventDefault();
        return;
      }
      if (mod && k === "z") {
        e.preventDefault();
        if (e.shiftKey) st.rehacer();
        else st.deshacer();
        return;
      }
      if (mod && k === "y") {
        e.preventDefault();
        st.rehacer();
        return;
      }
      if (mod || e.altKey) return;
      if (e.key === "Escape") {
        reiniciarBorrador();
        st.seleccionar({ tipo: "ninguna" });
        st.setHerramienta("seleccionar");
      } else if (e.key === "Enter") {
        if (st.herramienta === "poligono") cerrarPoligono();
        else if (st.herramienta === "camino") reiniciarBorrador();
      } else if (e.key === "Backspace" && st.herramienta === "poligono" && borrador.current.puntos.length > 0) {
        e.preventDefault();
        borrador.current = { ...borrador.current, puntos: borrador.current.puntos.slice(0, -1) };
        pedir();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        document.dispatchEvent(new CustomEvent("editor:borrar"));
      } else {
        const mapaTeclas: Record<string, Herramienta> = { v: "seleccionar", r: "rectangulo", p: "poligono", w: "varita", t: "arbol", x: "borrar_arboles", c: "camino", d: "puerta", n: "entrada", m: "medir" };
        const h = mapaTeclas[k];
        if (h) {
          reiniciarBorrador();
          st.setHerramienta(h);
        } else if (k === "g") st.alternarRejilla();
        else if (k === "f") encuadrar();
      }
    };
    const teclaArriba = (e: KeyboardEvent) => {
      if (e.key === " ") {
        espacio.current = false;
        cv.style.cursor = CURSOR[useEditor.getState().herramienta];
      }
    };

    cv.addEventListener("pointerdown", abajo);
    cv.addEventListener("pointermove", mover);
    cv.addEventListener("pointerup", arriba);
    cv.addEventListener("pointercancel", arriba);
    cv.addEventListener("dblclick", doble);
    cv.addEventListener("wheel", rueda, { passive: false });
    cv.addEventListener("contextmenu", sinMenu);
    window.addEventListener("keydown", teclaAbajo);
    window.addEventListener("keyup", teclaArriba);
    const alCambiarHerramienta = useEditor.subscribe((s, previo) => {
      if (s.herramienta !== previo.herramienta) {
        cv.style.cursor = CURSOR[s.herramienta];
        if (s.herramienta !== "camino") borrador.current = { ...borrador.current, nodoPrevio: null };
        if (s.herramienta !== "poligono" && s.herramienta !== "medir") borrador.current = { ...borrador.current, puntos: [] };
      }
    });
    return () => {
      observador.disconnect();
      desuscribir();
      alCambiarHerramienta();
      cancelAnimationFrame(pendiente.current);
      cv.removeEventListener("pointerdown", abajo);
      cv.removeEventListener("pointermove", mover);
      cv.removeEventListener("pointerup", arriba);
      cv.removeEventListener("pointercancel", arriba);
      cv.removeEventListener("dblclick", doble);
      cv.removeEventListener("wheel", rueda);
      cv.removeEventListener("contextmenu", sinMenu);
      window.removeEventListener("keydown", teclaAbajo);
      window.removeEventListener("keyup", teclaArriba);
    };
  }, []);

  // Cualquier cambio de propiedades (candidatos, croquis, tamaño del pincel) vuelve a pintar.
  useEffect(() => {
    useEditor.setState({});
  }, [props.candidatos, props.imagenCroquis, props.radioArbol, props.escalaAnalisis]);

  return (
    <div ref={caja} className="relative h-full w-full overflow-hidden bg-[#E4DDC6]">
      <canvas ref={lienzo} tabIndex={0} className="lienzo-editor absolute inset-0 h-full w-full outline-none" aria-label="Plano del mapa: dibuja y edita edificios, caminos y árboles" />
      <span ref={estado} className="pointer-events-none absolute bottom-2 left-2 rounded bg-tinta/80 px-2 py-0.5 font-mono text-xs text-papel" aria-hidden="true" />
    </div>
  );
}
