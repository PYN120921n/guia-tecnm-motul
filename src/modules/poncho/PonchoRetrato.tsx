"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { crearInstanciaPoncho, type InstanciaPoncho } from "./cargador";
import { aplicarPose, crearSuavizado, type PoseNombre } from "./poses";

function ModeloRetrato({ pose, alCargar }: { pose: PoseNombre; alCargar: () => void }) {
  const grupo = useRef<Group>(null);
  const [inst, setInst] = useState<InstanciaPoncho | null>(null);
  const [suavizado] = useState(crearSuavizado);
  const t = useRef(0);

  useEffect(() => {
    let vivo = true;
    let creada: InstanciaPoncho | null = null;
    crearInstanciaPoncho()
      .then((i) => {
        if (!vivo) {
          i.descartar();
          return;
        }
        creada = i;
        setInst(i);
        alCargar();
      })
      .catch(() => undefined);
    return () => {
      vivo = false;
      creada?.descartar();
    };
  }, [alCargar]);

  useFrame((_, dt) => {
    t.current += Math.min(dt, 0.05);
    if (!inst || !grupo.current) return;
    aplicarPose(inst.huesos, suavizado, { pose, t: t.current, fase: 0 }, dt, inst.cadera0);
    // Un leve vaivén de cuerpo entero para que se vea vivo aunque la pose sea fija.
    grupo.current.rotation.y = 0.32 * Math.sin(t.current * 0.55) - 0.12;
  });

  return <group ref={grupo}>{inst ? <primitive object={inst.raiz} /> : null}</group>;
}

/** Retrato 3D de Poncho (portada y fichas): su propio lienzo transparente, con luz de estudio. */
export default function PonchoRetrato({ pose = "saludar", alCargar }: { pose?: PoseNombre; alCargar: () => void }) {
  return (
    <Canvas
      flat
      dpr={[1, 2]}
      camera={{ fov: 30, position: [0, 13, 66], near: 1, far: 400 }}
      gl={{ alpha: true, antialias: true }}
      onCreated={({ camera }) => camera.lookAt(0, 13, 0)}
      aria-hidden="true"
    >
      <ambientLight color="#ffffff" intensity={Math.PI * 1.1} />
      <directionalLight color="#fff3dc" intensity={Math.PI * 0.95} position={[-30, 50, 60]} />
      <directionalLight color="#9fb4d8" intensity={Math.PI * 0.35} position={[40, 20, -20]} />
      <ModeloRetrato pose={pose} alCargar={alCargar} />
    </Canvas>
  );
}
