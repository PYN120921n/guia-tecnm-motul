import { Mesh, MeshLambertMaterial, type Material, type MeshStandardMaterial, type Object3D, type Texture } from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as clonarEsqueleto } from "three/examples/jsm/utils/SkeletonUtils.js";
import { HUESOS, type HuesosPoncho } from "./poses";

/** Modelo 3D de Poncho (mascota de los Felinos del TecNM Motul): 26 huesos, 6.1 MB, sin animaciones. */
export const PONCHO_GLB = "/poncho/felinos_rigged.glb";
/** Alto del modelo tal como viene en el GLB. */
export const ALTO_MODELO = 0.804;
/** Alto de Poncho en la maqueta (unidades del mapa). */
export const ALTO_PONCHO = 26;

let promesa: Promise<GLTF> | null = null;

/** Descarga el GLB una sola vez; las instancias se clonan a partir de este resultado. */
export function cargarPoncho(): Promise<GLTF> {
  promesa ??= new GLTFLoader().loadAsync(PONCHO_GLB).catch((e: unknown) => {
    promesa = null;
    throw e;
  });
  return promesa;
}

export interface InstanciaPoncho {
  raiz: Object3D;
  huesos: HuesosPoncho;
  /** Altura de reposo de la cadera (unidades del modelo). */
  cadera0: number;
  descartar: () => void;
}

/** Crea una instancia independiente (esqueleto propio) lista para animar. */
export async function crearInstanciaPoncho(altoUnidades: number = ALTO_PONCHO): Promise<InstanciaPoncho> {
  const gltf = await cargarPoncho();
  const raiz = clonarEsqueleto(gltf.scene);
  raiz.scale.setScalar(altoUnidades / ALTO_MODELO);

  const propios: Material[] = [];
  raiz.traverse((o) => {
    const malla = o as Mesh;
    if (!malla.isMesh) return;
    malla.frustumCulled = false;
    const original = malla.material as MeshStandardMaterial;
    const mapa: Texture | null = original.map ?? null;
    // Lambert: se ve parejo con la iluminación suave de la maqueta y es barato (el GLB usa PBR).
    const material = new MeshLambertMaterial({ map: mapa });
    malla.material = material;
    propios.push(material);
  });

  const huesos = {} as HuesosPoncho;
  for (const nombre of HUESOS) {
    const hueso = raiz.getObjectByName(nombre);
    if (!hueso) throw new Error(`El modelo de Poncho no trae el hueso «${nombre}».`);
    huesos[nombre] = hueso;
  }
  return {
    raiz,
    huesos,
    cadera0: huesos.Hips.position.y,
    // Las texturas son del GLB compartido: solo se liberan los materiales propios.
    descartar: () => propios.forEach((m) => m.dispose()),
  };
}
