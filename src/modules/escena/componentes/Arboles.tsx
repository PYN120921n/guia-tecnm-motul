"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, Matrix4, SRGBColorSpace, type InstancedMesh } from "three";
import type { Arbol } from "@/modules/datos";
import { datosArboles, type InstanciaArbol } from "../arboles";

const m4 = new Matrix4();
const col = new Color();

function llenar(malla: InstancedMesh, lista: readonly InstanciaArbol[]) {
  lista.forEach((t, i) => {
    // mapa (x, y, z) → Three (x, z, y); la escala vertical es sz
    m4.makeScale(t.sx, t.sz, t.sy).setPosition(t.x, t.z, t.y);
    malla.setMatrixAt(i, m4);
    malla.setColorAt(i, col.setRGB(t.color[0], t.color[1], t.color[2], SRGBColorSpace));
  });
  malla.instanceMatrix.needsUpdate = true;
  if (malla.instanceColor) malla.instanceColor.needsUpdate = true;
}

/** 178 árboles como 2 mallas instanciadas (troncos y lóbulos): 2 llamadas de dibujo en total. */
export function Arboles({ arboles, dim }: { arboles: readonly Arbol[]; dim: { ancho: number; alto: number } }) {
  const datos = useMemo(() => datosArboles(arboles, dim), [arboles, dim]);
  const troncos = useRef<InstancedMesh>(null);
  const lobulos = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    if (troncos.current) llenar(troncos.current, datos.troncos);
    if (lobulos.current) llenar(lobulos.current, datos.lobulos);
  }, [datos]);

  return (
    <>
      <instancedMesh ref={troncos} args={[undefined, undefined, datos.troncos.length]} frustumCulled={false}>
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshLambertMaterial />
      </instancedMesh>
      <instancedMesh ref={lobulos} args={[undefined, undefined, datos.lobulos.length]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 1]} />
        <meshLambertMaterial flatShading />
      </instancedMesh>
    </>
  );
}
