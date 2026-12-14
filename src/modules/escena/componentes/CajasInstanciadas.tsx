"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, Euler, Matrix4, Quaternion, Vector3, type InstancedMesh } from "three";
import type { Indices } from "@/modules/datos";
import { cajasAutosZonas, cajasDecoracionZonas } from "../zonas";

const m4 = new Matrix4();
const q = new Quaternion();
const e = new Euler();
const pos = new Vector3();
const esc = new Vector3();
const col = new Color();

/** Autos, canastas y porterías: cajas con matriz y color por instancia (una sola llamada de dibujo). */
export function CajasInstanciadas({ idx }: { idx: Indices }) {
  const cajas = useMemo(() => [...cajasAutosZonas(idx.edificios), ...cajasDecoracionZonas(idx)], [idx]);
  const malla = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const m = malla.current;
    if (!m) return;
    cajas.forEach((c, i) => {
      // mapa (x, y, z) → Three (x, z, y); el ángulo del mapa se invierte al girar sobre el eje y de Three
      pos.set(c.x, c.z0 + c.sz / 2, c.y);
      q.setFromEuler(e.set(0, -c.ang, 0));
      esc.set(c.sx, c.sz, c.sy);
      m.setMatrixAt(i, m4.compose(pos, q, esc));
      m.setColorAt(i, col.set(c.color));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [cajas]);

  // `key` fuerza a recrear la malla cuando cambia la cantidad de instancias (el editor agrega y quita zonas).
  return (
    <instancedMesh key={cajas.length} ref={malla} args={[undefined, undefined, Math.max(1, cajas.length)]} frustumCulled={false} count={cajas.length}>
      <boxGeometry args={[1, 1, 1]} />
      <meshLambertMaterial />
    </instancedMesh>
  );
}
