"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { alturaTecho } from "../interior";
import { useEscena } from "../store";

/** Alfiler dorado flotante sobre los edificios resaltados (selección o lugares de una carrera). */
export function Marcadores() {
  const resaltados = useEscena((s) => s.seleccion.resaltados);
  const idx = useEscena((s) => s.idx);
  if (!idx) return null;
  return (
    <>
      {resaltados.map((c) => {
        const b = idx.edificioPorCodigo.get(c);
        return b ? <Alfiler key={c} codigo={c} x={b.cx} y={b.cy} alto={b.alto} /> : null;
      })}
    </>
  );
}

function Alfiler({ codigo, x, y, alto }: { codigo: string; x: number; y: number; alto: number }) {
  const g = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const abierto = useEscena.getState().seleccion.abierto === codigo;
    const base = abierto ? alturaTecho(alto, 1) : alto;
    g.current.position.y = base + 20 + Math.sin(clock.elapsedTime * 3) * 2.6;
    g.current.rotation.y = clock.elapsedTime * 1.2;
  });
  return (
    <group ref={g} position={[x, alto + 20, y]}>
      <mesh position={[0, 5.2, 0]}>
        <sphereGeometry args={[4.4, 20, 14]} />
        <meshLambertMaterial color="#D6AE3A" emissive="#8A6A12" emissiveIntensity={0.6} />
      </mesh>
      <mesh rotation={[Math.PI, 0, 0]} position={[0, 0, 0]}>
        <coneGeometry args={[3.2, 8, 14]} />
        <meshLambertMaterial color="#D6AE3A" emissive="#8A6A12" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}
