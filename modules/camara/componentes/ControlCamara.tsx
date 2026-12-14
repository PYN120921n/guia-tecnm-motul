"use client";

/* eslint-disable react-hooks/immutability -- los objetos de Three (materiales, texturas, cámara) se animan a propósito dentro de useFrame, fuera del ciclo de render de React */
import { useEffect, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { PerspectiveCamera } from "three";
import { rutaVivo, useRuta } from "@/modules/ruta";
import { camaraApi } from "../api";
import { ControladorOrbital } from "../controlador";
import type { DimMapa } from "../orbital";

/** Conecta el controlador orbital con el Canvas: gestos, teclado y un paso por cuadro. */
export function ControlCamara({ dim, giroAutomatico = false, teclado = true }: { dim: DimMapa; giroAutomatico?: boolean; teclado?: boolean }) {
  const gl = useThree((s) => s.gl);
  const aspecto = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const [ctrl] = useState(() => new ControladorOrbital(dim, aspecto));

  useEffect(() => {
    camaraApi.actual = ctrl;
    const desconectar = ctrl.adjuntar(gl.domElement, teclado);
    return () => {
      desconectar();
      if (camaraApi.actual === ctrl) camaraApi.actual = null;
    };
  }, [ctrl, gl, teclado]);

  useEffect(() => {
    ctrl.auto(giroAutomatico);
  }, [ctrl, giroAutomatico]);

  useFrame((state, dt) => {
    ctrl.aspecto = state.size.width / Math.max(1, state.size.height);
    ctrl.vertical = state.size.width < 768;
    const r = useRuta.getState();
    ctrl.seguirA = r.seguir && r.estado === "caminando" && rutaVivo.activa ? { x: rutaVivo.x, y: rutaVivo.y } : null;
    ctrl.actualizar(dt, state.camera as PerspectiveCamera);
  });

  return null;
}
