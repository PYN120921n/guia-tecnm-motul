"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { agregarArbol, crearEdificio, vaciarMapa } from "./edicion";
import { detectarArboles, detectarEdificios, trazarConVarita, type Candidato, type ImagenPix } from "./croquis";
import { presetPorId } from "./presets";
import { useEditor } from "./store";

type P = [number, number];

/** Estado y acciones del croquis subido: imagen de fondo, varita mágica y detección automática de edificios y árboles. */
export function useCroquis(avisar: (texto: string) => void) {
  const doc = useEditor((s) => s.doc);
  const [imagen, setImagen] = useState<HTMLImageElement | null>(null);
  const [analisis, setAnalisis] = useState<ImagenPix | null>(null);
  const [crudos, setCrudos] = useState<Candidato[]>([]);
  const [tolerancia, setTolerancia] = useState(32);
  const [modo, setModo] = useState<"lineas" | "color">("lineas");
  const [sensibilidad, setSensibilidad] = useState(50);
  const urlPrevia = useRef<string | null>(null);

  const W = doc?.campus.mapa_ancho ?? 1;
  const H = doc?.campus.mapa_alto ?? 1;
  const aMapa = useCallback((q: P): P => [(q[0] * W) / (analisis?.ancho ?? 1), (q[1] * H) / (analisis?.alto ?? 1)], [W, H, analisis]);

  /** Candidatos ya en unidades del mapa (así el lienzo los dibuja sin conversiones). */
  const candidatos = useMemo<Candidato[]>(() => crudos.map((c) => ({ ...c, poligono: c.poligono.map(aMapa) })), [crudos, aMapa]);

  const cargarArchivo = useCallback(
    async (archivo: File) => {
      if (!archivo.type.startsWith("image/")) {
        avisar("Elige una imagen (PNG, JPG o WebP).");
        return;
      }
      const url = URL.createObjectURL(archivo);
      const img = new Image();
      img.src = url;
      try {
        await img.decode();
      } catch {
        URL.revokeObjectURL(url);
        avisar("No pude leer esa imagen.");
        return;
      }
      if (urlPrevia.current) URL.revokeObjectURL(urlPrevia.current);
      urlPrevia.current = url;
      const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
      const lienzo = document.createElement("canvas");
      lienzo.width = Math.max(1, Math.round(img.naturalWidth * k));
      lienzo.height = Math.max(1, Math.round(img.naturalHeight * k));
      const ctx = lienzo.getContext("2d", { willReadFrequently: true })!;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, lienzo.width, lienzo.height);
      ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
      setImagen(img);
      setAnalisis({ ancho: lienzo.width, alto: lienzo.height, datos: ctx.getImageData(0, 0, lienzo.width, lienzo.height).data });
      setCrudos([]);
      useEditor.getState().setCroquis({ url, ancho: img.naturalWidth, alto: img.naturalHeight, opacidad: 0.6, visible: true });
      avisar("Croquis cargado. Puedes empezar un mapa nuevo con él o usarlo como guía sobre el mapa actual.");
    },
    [avisar],
  );

  const quitar = useCallback(() => {
    if (urlPrevia.current) URL.revokeObjectURL(urlPrevia.current);
    urlPrevia.current = null;
    setImagen(null);
    setAnalisis(null);
    setCrudos([]);
    useEditor.getState().setCroquis(null);
  }, []);

  /** Vacía el mapa y lo dimensiona con la proporción del croquis (1600 u de ancho). */
  const empezarNuevo = useCallback(() => {
    const st = useEditor.getState();
    if (!st.croquis) return;
    const alto = Math.max(200, Math.round((1600 * st.croquis.alto) / st.croquis.ancho));
    st.aplicar((d) => vaciarMapa(d, 1600, alto));
    st.seleccionar({ tipo: "ninguna" });
    avisar("Mapa nuevo listo. Usa «Detectar edificios» o la varita mágica para trazar sobre el croquis.");
  }, [avisar]);

  const varita = useCallback(
    (p: P) => {
      const st = useEditor.getState();
      const d = st.doc;
      if (!d || !analisis) {
        avisar("Primero sube un croquis para usar la varita mágica.");
        return;
      }
      const forma = trazarConVarita(analisis, (p[0] * analisis.ancho) / d.campus.mapa_ancho, (p[1] * analisis.alto) / d.campus.mapa_alto, tolerancia);
      if (!forma) {
        avisar("No encontré una forma cerrada ahí. Sube la tolerancia o prueba «Detectar edificios».");
        return;
      }
      const r = crearEdificio(d, presetPorId(st.presetId), forma.poligono.map(aMapa));
      st.aplicar(() => r.doc);
      st.seleccionar({ tipo: "edificio", codigo: r.codigo });
    },
    [analisis, tolerancia, aMapa, avisar],
  );

  const detectar = useCallback(() => {
    if (!analisis) return;
    const lista = detectarEdificios(analisis, { modo, sensibilidad });
    setCrudos(lista);
    avisar(lista.length > 0 ? `Encontré ${lista.length} posibles edificios (en dorado). Revísalos y agrégalos.` : "No encontré edificios. Cambia el tipo de croquis o la sensibilidad.");
  }, [analisis, modo, sensibilidad, avisar]);

  const agregarCandidatos = useCallback(() => {
    const st = useEditor.getState();
    const d0 = st.doc;
    if (!d0 || candidatos.length === 0) return;
    const preset = presetPorId(st.presetId);
    let d = d0;
    for (const c of candidatos) d = crearEdificio(d, preset, c.poligono).doc;
    st.aplicar(() => d);
    setCrudos([]);
    avisar(`Se agregaron ${candidatos.length} edificios. Ajusta nombres, alturas y colores en el panel.`);
  }, [candidatos, avisar]);

  const arboles = useCallback(() => {
    const st = useEditor.getState();
    const d0 = st.doc;
    if (!d0 || !analisis) return;
    const lista = detectarArboles(analisis, sensibilidad);
    if (lista.length === 0) {
      avisar("No encontré árboles verdes en el croquis.");
      return;
    }
    const k = d0.campus.mapa_ancho / analisis.ancho;
    let d = d0;
    for (const a of lista) {
      const [x, y] = aMapa([a.x, a.y]);
      d = agregarArbol(d, x, y, Math.min(20, Math.max(3, a.r * k))).doc;
    }
    st.aplicar(() => d);
    avisar(`Se agregaron ${lista.length} árboles.`);
  }, [analisis, sensibilidad, aMapa, avisar]);

  return { imagen, analisis, candidatos, tolerancia, setTolerancia, modo, setModo, sensibilidad, setSensibilidad, cargarArchivo, quitar, empezarNuevo, varita, detectar, agregarCandidatos, arboles, descartarCandidatos: () => setCrudos([]) };
}

export type EstadoCroquis = ReturnType<typeof useCroquis>;
