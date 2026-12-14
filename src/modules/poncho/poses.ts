import type { Object3D } from "three";

/**
 * Animación procedural de Poncho (el GLB trae 26 huesos y ninguna animación).
 * Eje del modelo: Y arriba, Z al frente, +X = izquierda de Poncho. Todos los huesos están en reposo con
 * rotación nula (pose en T: los brazos salen por ±X), así que cada giro es directo y legible:
 *   brazo izquierdo (+X): z negativo lo baja · brazo derecho (−X): z positivo lo baja
 *   muslos: x negativo = hacia delante · rodillas: x positivo = flexión · antebrazos: y hacia delante
 * Orden de Euler: «XYZ» (el giro en x se aplica al final, en el sistema del padre).
 */
export const HUESOS = [
  "Hips", "Spine", "Spine1", "Spine2", "Neck", "Head",
  "LeftShoulder", "LeftArm", "LeftForeArm", "LeftHand",
  "RightShoulder", "RightArm", "RightForeArm", "RightHand",
  "LeftUpLeg", "LeftLeg", "LeftFoot", "LeftToeBase",
  "RightUpLeg", "RightLeg", "RightFoot", "RightToeBase",
  "Tail1", "Tail2", "Tail3", "Tail4",
] as const;

export type NombreHueso = (typeof HUESOS)[number];
export type Giro = readonly [number, number, number];
export type Giros = Partial<Record<NombreHueso, Giro>>;
export type HuesosPoncho = Record<NombreHueso, Object3D>;
export type PoseNombre = "reposo" | "saludar" | "caminar" | "senalar" | "festejar" | "invitar";

export interface EntradaPose {
  pose: PoseNombre;
  /** Segundos (reloj continuo para la respiración, la cola y los gestos). */
  t: number;
  /** Fase de la zancada en radianes (avanza según la distancia recorrida). */
  fase: number;
}

export interface ResultadoPose {
  giros: Giros;
  /** Desplazamiento vertical de la cadera (unidades del modelo, que mide 0.804 de alto). */
  elevacion: number;
}

/** Longitud (unidades del mapa) de un ciclo completo de zancada: dos pasos. */
export const ZANCADA_UNIDADES = 40;

export function objetivoPose({ pose, t, fase }: EntradaPose): ResultadoPose {
  const resp = Math.sin(t * 1.7);
  const cola = (retraso: number, amp: number) => amp * Math.sin(t * 1.3 - retraso);

  // Base relajada: brazos caídos junto al cuerpo, respiración y cola que se mece.
  const g: Giros = {
    Spine: [0.02 * resp, 0, 0],
    Spine1: [0.015 * resp, 0, 0],
    Head: [-0.02 * resp, 0, 0],
    LeftArm: [0, 0, -1.2],
    RightArm: [0, 0, 1.2],
    LeftForeArm: [0, -0.22, 0],
    RightForeArm: [0, 0.22, 0],
    LeftHand: [0, 0, -0.05],
    RightHand: [0, 0, 0.05],
    Tail1: [0.15, cola(0, 0.14), 0],
    Tail2: [0.1, cola(0.7, 0.2), 0],
    Tail3: [0.05, cola(1.4, 0.24), 0],
    Tail4: [0, cola(2.1, 0.26), 0],
  };
  let elevacion = 0;

  switch (pose) {
    case "caminar": {
      const s = Math.sin(fase);
      const c = Math.cos(fase);
      g.LeftUpLeg = [-0.7 * s, 0, 0];
      g.RightUpLeg = [0.7 * s, 0, 0];
      g.LeftLeg = [0.95 * Math.max(0, c), 0, 0];
      g.RightLeg = [0.95 * Math.max(0, -c), 0, 0];
      g.LeftFoot = [0.2 * Math.max(0, -c), 0, 0];
      g.RightFoot = [0.2 * Math.max(0, c), 0, 0];
      g.LeftArm = [0.6 * s, 0, -1.2];
      g.RightArm = [-0.6 * s, 0, 1.2];
      g.LeftForeArm = [0, -0.25 - 0.4 * Math.max(0, -s), 0];
      g.RightForeArm = [0, 0.25 + 0.4 * Math.max(0, s), 0];
      g.Hips = [0, -0.1 * s, 0];
      g.Spine = [0.05, 0.12 * s, 0];
      g.Spine1 = [0.02, 0.06 * s, 0];
      g.Head = [-0.05, -0.1 * s, 0];
      g.Tail1 = [0.2, 0.22 * s, 0];
      g.Tail2 = [0.12, 0.28 * Math.sin(fase - 0.6), 0];
      g.Tail3 = [0.06, 0.32 * Math.sin(fase - 1.2), 0];
      g.Tail4 = [0, 0.34 * Math.sin(fase - 1.8), 0];
      elevacion = -0.036 * Math.abs(s) + 0.008 * Math.cos(2 * fase);
      break;
    }
    case "saludar": {
      const w = Math.sin(t * 8);
      g.RightArm = [0, 0.22, -1.05 + 0.06 * Math.sin(t * 2)];
      g.RightForeArm = [0, 0, -0.52 + 0.45 * w];
      g.RightHand = [0, 0, 0.25 * Math.sin(t * 8 + 1)];
      g.Spine = [0.02 * resp, 0.08, 0.03];
      g.Head = [-0.02, -0.08, 0.07];
      break;
    }
    case "senalar": {
      g.RightArm = [0, 1.15, -0.45 + 0.04 * Math.sin(t * 3)];
      g.RightForeArm = [0, 0, 0];
      g.RightHand = [0, 0, 0];
      g.Spine = [0.02 * resp, -0.12, 0];
      g.Head = [-0.03, -0.22, 0];
      break;
    }
    case "festejar": {
      const b = Math.sin(t * 9);
      g.LeftArm = [0, 0, 1.25 + 0.1 * b];
      g.RightArm = [0, 0, -1.25 - 0.1 * b];
      g.LeftForeArm = [0, 0, 0.25 * b];
      g.RightForeArm = [0, 0, -0.25 * b];
      g.Spine = [0, 0, 0.05 * b];
      g.Head = [-0.12, 0, 0.04 * b];
      g.LeftUpLeg = [-0.18, 0, 0];
      g.RightUpLeg = [-0.18, 0, 0];
      g.LeftLeg = [0.32 * (1 - Math.abs(Math.sin(t * 9))), 0, 0];
      g.RightLeg = [0.32 * (1 - Math.abs(Math.sin(t * 9))), 0, 0];
      g.Tail1 = [0.3, 0.3 * b, 0];
      elevacion = 0.05 * Math.abs(Math.sin(t * 9)) - 0.012;
      break;
    }
    case "invitar": {
      g.LeftArm = [0, -0.35, -0.55 + 0.05 * Math.sin(t * 2)];
      g.RightArm = [0, 0.35, 0.55 - 0.05 * Math.sin(t * 2)];
      g.LeftForeArm = [0, -0.5, 0];
      g.RightForeArm = [0, 0.5, 0];
      g.Head = [0.02 * Math.sin(t * 2), 0, 0.03 * Math.sin(t * 1.1)];
      break;
    }
    case "reposo":
      break;
  }
  return { giros: g, elevacion };
}

const CERO: Giro = [0, 0, 0];

/** Giros actuales (suavizados) para pasar de una pose a otra sin saltos. */
export interface Suavizado {
  giros: Map<NombreHueso, [number, number, number]>;
  elevacion: number;
}

export const crearSuavizado = (): Suavizado => ({ giros: new Map(), elevacion: 0 });

/** Aplica la pose a los huesos con un suavizado exponencial. `cadera0` es la altura de reposo de la cadera. */
export function aplicarPose(h: HuesosPoncho, s: Suavizado, entrada: EntradaPose, dt: number, cadera0: number): void {
  const { giros, elevacion } = objetivoPose(entrada);
  const k = 1 - Math.exp(-14 * Math.min(dt, 0.1));
  for (const nombre of HUESOS) {
    const objetivo = giros[nombre] ?? CERO;
    let actual = s.giros.get(nombre);
    if (!actual) {
      actual = [objetivo[0], objetivo[1], objetivo[2]];
      s.giros.set(nombre, actual);
    }
    actual[0] += (objetivo[0] - actual[0]) * k;
    actual[1] += (objetivo[1] - actual[1]) * k;
    actual[2] += (objetivo[2] - actual[2]) * k;
    h[nombre].rotation.set(actual[0], actual[1], actual[2]);
  }
  s.elevacion += (elevacion - s.elevacion) * k;
  h.Hips.position.y = cadera0 + s.elevacion;
}
