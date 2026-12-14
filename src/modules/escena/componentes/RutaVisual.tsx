"use client";

/* eslint-disable react-hooks/immutability -- los objetos de Three (materiales, texturas, cámara) se animan a propósito dentro de useFrame, fuera del ciclo de render de React */
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, DoubleSide, type Mesh, type Texture } from "three";
import { geometriaCinta, useRuta, type P2 } from "@/modules/ruta";
import { crearFlechasRuta } from "../texturas";

const ANCHO_CINTA = 9;
const PERIODO = 18;

function Cinta({ puntos }: { puntos: readonly P2[] }) {
  const tex = useMemo<Texture>(() => crearFlechasRuta(), []);
  const geo = useMemo(() => {
    const g = geometriaCinta(puntos, ANCHO_CINTA, 0.9, PERIODO);
    const bg = new BufferGeometry();
    bg.setAttribute("position", new BufferAttribute(g.posiciones, 3));
    bg.setAttribute("uv", new BufferAttribute(g.uvs, 2));
    bg.setIndex(new BufferAttribute(g.indices, 1));
    bg.computeBoundingSphere();
    return bg;
  }, [puntos]);
  useEffect(
    () => () => {
      tex.dispose();
      geo.dispose();
    },
    [tex, geo],
  );
  useFrame((_, dt) => {
    // La textura avanza hacia el destino (u crece a lo largo del recorrido).
    tex.offset.x -= Math.min(dt, 0.05) * 1.1;
  });
  return (
    <mesh geometry={geo} renderOrder={2} raycast={() => undefined}>
      <meshBasicMaterial map={tex} transparent depthWrite={false} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}

function Anillo({ x, y }: { x: number; y: number }) {
  const malla = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!malla.current) return;
    const k = 1 + 0.16 * Math.sin(clock.elapsedTime * 4);
    malla.current.scale.set(k, k, 1);
  });
  return (
    <mesh ref={malla} rotation={[-Math.PI / 2, 0, 0]} position={[x, 1.4, y]} renderOrder={3} raycast={() => undefined}>
      <ringGeometry args={[9, 12.5, 44]} />
      <meshBasicMaterial color="#D6AE3A" transparent opacity={0.92} depthWrite={false} side={DoubleSide} />
    </mesh>
  );
}

/** Cinta animada con flechas desde la entrada hasta la puerta del destino, y un anillo que pulsa en la puerta. */
export function RutaVisual() {
  const plan = useRuta((s) => s.plan);
  if (!plan) return null;
  return (
    <>
      <Cinta puntos={plan.puntos} />
      <Anillo x={plan.destino.x} y={plan.destino.y} />
    </>
  );
}
