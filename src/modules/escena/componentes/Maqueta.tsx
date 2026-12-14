"use client";

import { useEffect, useMemo, useState } from "react";
import type { Texture } from "three";
import type { Arbol, Indices } from "@/modules/datos";
import type { EstiloMapa, Arista, Nodo } from "@/modules/datos";
import { GROSOR_MESA, MARGEN_MESA, crearPlaca, crearSombra, crearSuelo, crearSueloDesdeImagen } from "../texturas";
import { segmentosDeCaminos } from "../caminos";
import { clicSuelo } from "./entrada";

interface Props {
  idx: Indices;
  arboles: readonly Arbol[];
  estilo: EstiloMapa;
  nodos: readonly Nodo[];
  aristas: readonly Arista[];
  /** Rótulo de la placa frontal de la mesa. */
  titulo: string;
  /** Vista previa del editor: el suelo se reemplaza por el croquis subido. */
  croquisUrl?: string | null;
}

/** Mesa de la maqueta: suelo procedural, borde, placa frontal y sombra. */
export function Maqueta({ idx, arboles, estilo, nodos, aristas, titulo, croquisUrl = null }: Props) {
  const [suelo, setSuelo] = useState<Texture | null>(null);
  const [placa, setPlaca] = useState<Texture | null>(null);
  const W = idx.mapaAncho;
  const H = idx.mapaAlto;
  const M = MARGEN_MESA;
  const G = GROSOR_MESA;

  const caminos = useMemo(() => (estilo.caminosDesdeGrafo ? segmentosDeCaminos(nodos, aristas) : []), [estilo.caminosDesdeGrafo, nodos, aristas]);

  useEffect(() => {
    let cancelado = false;
    (async () => {
      const t = croquisUrl
        ? await crearSueloDesdeImagen(croquisUrl, W, H)
        : await crearSuelo({ edificios: idx.edificios, arboles, caminosUrl: estilo.caminosCapa, ancho: W, alto: H, caminos });
      if (cancelado) t.dispose();
      else setSuelo(t);
    })().catch(() => undefined);
    return () => {
      cancelado = true;
    };
  }, [idx, arboles, estilo.caminosCapa, caminos, croquisUrl, W, H]);
  useEffect(() => () => suelo?.dispose(), [suelo]);

  useEffect(() => {
    let cancelado = false;
    (async () => {
      // La placa usa Lato: esperar a que cargue la fuente evita que salga con la de respaldo.
      await document.fonts?.load("700 46px Lato").catch(() => undefined);
      const t = crearPlaca(titulo);
      if (cancelado) t.dispose();
      else setPlaca(t);
    })().catch(() => undefined);
    return () => {
      cancelado = true;
    };
  }, [titulo]);
  useEffect(() => () => placa?.dispose(), [placa]);

  const sombra = useMemo(() => crearSombra(), []);
  useEffect(() => () => sombra.dispose(), [sombra]);
  const alturaPlaca = G * 0.8;

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[W / 2, 0.05, H / 2]} onClick={clicSuelo}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial map={suelo ?? undefined} color={suelo ? "#ffffff" : "#7EA864"} />
      </mesh>

      {/* mesa: cara superior verde (borde visible), lados de carbón */}
      <mesh position={[W / 2, -G / 2, H / 2]}>
        <boxGeometry args={[W + 2 * M, G, H + 2 * M]} />
        <meshLambertMaterial attach="material-0" color="#352F21" />
        <meshLambertMaterial attach="material-1" color="#352F21" />
        <meshLambertMaterial attach="material-2" color="#628E54" />
        <meshLambertMaterial attach="material-3" color="#211D13" />
        <meshLambertMaterial attach="material-4" color="#352F21" />
        <meshLambertMaterial attach="material-5" color="#352F21" />
      </mesh>

      {/* filete dorado del borde */}
      <lineLoop position={[0, 0.3, 0]}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[new Float32Array([-M, 0, -M, W + M, 0, -M, W + M, 0, H + M, -M, 0, H + M]), 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#C9A227" />
      </lineLoop>

      {placa ? (
        <mesh position={[W / 2, -G / 2, H + M + 0.2]}>
          <planeGeometry args={[alturaPlaca * (1600 / 120), alturaPlaca]} />
          <meshBasicMaterial map={placa} />
        </mesh>
      ) : null}

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[W / 2, -G - 1.5, H / 2]}>
        <planeGeometry args={[W * 1.5, H * 1.9]} />
        <meshBasicMaterial map={sombra} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}
