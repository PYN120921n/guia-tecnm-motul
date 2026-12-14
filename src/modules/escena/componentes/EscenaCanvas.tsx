"use client";

import { useEffect, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ControlCamara } from "@/modules/camara/componentes/ControlCamara";
import { PLANO_LEJANO } from "@/modules/camara/orbital";
import { FOV_GRADOS } from "@/modules/config";
import type { Indices } from "@/modules/datos";
import { PonchoEscena } from "@/modules/poncho/PonchoEscena";
import { useMundo } from "../mundo";
import { useEscena } from "../store";
import { ArcoEntrada } from "./Arco";
import { Arboles } from "./Arboles";
import { CajasInstanciadas } from "./CajasInstanciadas";
import { Edificios } from "./Edificios";
import { EtiquetasCapa, ProyectorEtiquetas } from "./Etiquetas";
import { Luces } from "./Luces";
import { Maqueta } from "./Maqueta";
import { Marcadores } from "./Marcadores";
import { RutaVisual } from "./RutaVisual";

/** Avanza el recorrido automático de una carrera (una parada cada ~4.6 s). */
function TickRecorrido() {
  useFrame((_, dt) => useEscena.getState().tickRecorrido(Math.min(dt, 0.1)));
  return null;
}

/** El puntero cambia a «mano» al pasar sobre un edificio o espacio. */
function CursorHover() {
  const dom = useThree((s) => s.gl.domElement);
  useEffect(
    () =>
      useEscena.subscribe((s, previo) => {
        if (s.hover !== previo.hover) dom.style.cursor = s.hover ? "pointer" : "";
      }),
    [dom],
  );
  return null;
}

export interface EscenaCanvasProps {
  idx: Indices;
  /** Texto del letrero del arco (p. ej. «BIENVENIDO · ITS MOTUL»). */
  textoArco: string;
  textoEntrada: string;
  giroAutomatico?: boolean;
  /** Vista previa del editor: reemplaza el suelo por el croquis. */
  croquisUrl?: string | null;
  mostrarPoncho?: boolean;
  /** Atajos de teclado de la cámara (W A S D, Q E, + −). El editor los desactiva porque tiene los suyos. */
  teclado?: boolean;
}

/** Lienzo 3D completo de la maqueta: mesa, edificios, árboles, decorado, ruta, Poncho y cámara. */
export default function EscenaCanvas({ idx, textoArco, textoEntrada, giroAutomatico = false, croquisUrl = null, mostrarPoncho = true, teclado = true }: EscenaCanvasProps) {
  const arboles = useMundo((s) => s.arboles);
  const estilo = useMundo((s) => s.estilo);
  const nodos = useMundo((s) => s.nodos);
  const aristas = useMundo((s) => s.aristas);
  const nombreCampus = useMundo((s) => s.nombreCampus);
  const entradaGrados = useMundo((s) => s.entradaGrados);
  const dim = useMemo(() => ({ ancho: idx.mapaAncho, alto: idx.mapaAlto }), [idx.mapaAncho, idx.mapaAlto]);
  const titulo = `${(nombreCampus || "Campus").toUpperCase()} · MAQUETA ESQUEMÁTICA 3D`;

  return (
    <div className="cielo absolute inset-0 overflow-hidden">
      <Canvas
        flat
        dpr={[1, 2]}
        camera={{ fov: FOV_GRADOS, near: 3, far: PLANO_LEJANO, position: [dim.ancho / 2, 900, dim.alto * 2] }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        style={{ touchAction: "none" }}
      >
        <Luces />
        <Maqueta idx={idx} arboles={arboles} estilo={estilo} nodos={nodos} aristas={aristas} titulo={titulo} croquisUrl={croquisUrl} />
        <Arboles arboles={arboles} dim={dim} />
        <Edificios idx={idx} />
        <CajasInstanciadas idx={idx} />
        <ArcoEntrada entrada={idx.entrada} grados={entradaGrados} texto={textoArco} />
        <Marcadores />
        <RutaVisual />
        {mostrarPoncho ? <PonchoEscena /> : null}
        <ControlCamara key={`${dim.ancho}x${dim.alto}`} dim={dim} giroAutomatico={giroAutomatico} teclado={teclado} />
        <ProyectorEtiquetas />
        <TickRecorrido />
        <CursorHover />
      </Canvas>
      <EtiquetasCapa idx={idx} textoEntrada={textoEntrada} />
    </div>
  );
}
