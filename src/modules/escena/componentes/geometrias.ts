import { BufferAttribute, BufferGeometry } from "three";
import type { GeometriaPlana } from "../paredes";

export function aBufferGeometry(g: GeometriaPlana): BufferGeometry {
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(g.posiciones, 3));
  geo.setAttribute("normal", new BufferAttribute(g.normales, 3));
  geo.setAttribute("uv", new BufferAttribute(g.uvs, 2));
  geo.setIndex(new BufferAttribute(g.indices, 1));
  geo.computeBoundingSphere();
  return geo;
}

export function lineaCerrada(puntos: Float32Array): BufferGeometry {
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(puntos, 3));
  return geo;
}
