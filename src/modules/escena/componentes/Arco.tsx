"use client";

import { useEffect, useMemo } from "react";
import { MeshBasicMaterial, MeshLambertMaterial } from "three";
import { crearLetrero } from "../texturas";

/**
 * Arco de la entrada con el letrero «BIENVENIDO · …» y la caseta de vigilancia (decorado de Escena.pde).
 * Se coloca 14 unidades por delante del nodo de entrada y se orienta según su orientación (0° = mira al norte).
 */
export function ArcoEntrada({ entrada, grados, texto }: { entrada: { x: number; y: number } | null; grados: number; texto: string }) {
  const letrero = useMemo(() => crearLetrero(texto), [texto]);
  const materiales = useMemo(() => {
    const carbon = new MeshLambertMaterial({ color: "#2A251A" });
    const frente = new MeshBasicMaterial({ map: letrero });
    return { carbon, frente, caras: [carbon, carbon, carbon, carbon, frente, frente] };
  }, [letrero]);
  useEffect(
    () => () => {
      letrero.dispose();
      materiales.carbon.dispose();
      materiales.frente.dispose();
    },
    [letrero, materiales],
  );
  if (!entrada) return null;

  const th = (grados * Math.PI) / 180;
  const cx = entrada.x + Math.sin(th) * 14;
  const cy = entrada.y - Math.cos(th) * 14;
  return (
    <group position={[cx, 0, cy]} rotation={[0, -th, 0]}>
      <mesh position={[-30, 27, 0]}>
        <boxGeometry args={[6, 54, 6]} />
        <meshLambertMaterial color="#E9E3D3" />
      </mesh>
      <mesh position={[30, 27, 0]}>
        <boxGeometry args={[6, 54, 6]} />
        <meshLambertMaterial color="#E9E3D3" />
      </mesh>
      <mesh position={[0, 54, 0]} material={materiales.caras}>
        <boxGeometry args={[72, 13, 5]} />
      </mesh>
      <mesh position={[50, 6.5, -12]}>
        <boxGeometry args={[11, 13, 11]} />
        <meshLambertMaterial color="#D8CFB8" />
      </mesh>
      <mesh position={[50, 14, -12]}>
        <boxGeometry args={[14, 2, 14]} />
        <meshLambertMaterial color="#B5502A" />
      </mesh>
    </group>
  );
}
