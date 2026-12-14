"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Sprite, SpriteMaterial, TextureLoader, type Group } from "three";
import { VEL_PASEO } from "@/modules/config";
import { registroEtiquetas } from "@/modules/escena/etiquetas-registro";
import { useMundo } from "@/modules/escena/mundo";
import { useEscena } from "@/modules/escena/store";
import { Polilinea, rutaVivo, useRuta } from "@/modules/ruta";
import { ALTO_PONCHO, crearInstanciaPoncho, type InstanciaPoncho } from "./cargador";
import { aplicarPose, crearSuavizado, ZANCADA_UNIDADES, type PoseNombre } from "./poses";

const ORIGEN = { x: 0, y: 0 };

/** Respaldo si el GLB no carga: sprite del PNG de la mascota, siempre de frente. */
function PonchoSprite() {
  const sprite = useMemo(() => {
    const material = new SpriteMaterial({ map: new TextureLoader().load("/poncho/poncho.saludando.png"), transparent: true });
    const s = new Sprite(material);
    s.center.set(0.5, 0);
    s.scale.set(ALTO_PONCHO * 0.743, ALTO_PONCHO, 1);
    return s;
  }, []);
  useEffect(
    () => () => {
      sprite.material.map?.dispose();
      sprite.material.dispose();
    },
    [sprite],
  );
  return <primitive object={sprite} />;
}

/**
 * Poncho en la maqueta: espera en la entrada (saluda de vez en cuando) y, con una ruta activa, camina por ella
 * mirando hacia donde va. El avance vive en `rutaVivo` (fuera de React) y el estado discreto en `useRuta`.
 */
export function PonchoEscena() {
  const grupo = useRef<Group>(null);
  const [inst, setInst] = useState<InstanciaPoncho | null>(null);
  const [fallo, setFallo] = useState(false);
  const plan = useRuta((s) => s.plan);
  const polilinea = useMemo(() => (plan ? new Polilinea(plan.puntos) : null), [plan]);
  const [suavizado] = useState(crearSuavizado);
  const marcha = useRef({ t: 0, fase: 0, yaw: Number.NaN });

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
      })
      .catch(() => {
        if (vivo) setFallo(true);
      });
    return () => {
      vivo = false;
      creada?.descartar();
    };
  }, []);

  useFrame((_, dtBruto) => {
    const g = grupo.current;
    if (!g) return;
    const dt = Math.min(dtBruto, 0.05);
    const m = marcha.current;
    m.t += dt;

    const entrada = useEscena.getState().idx?.entrada ?? ORIGEN;
    const { estado, velocidad, version } = useRuta.getState();
    let x = entrada.x;
    let y = entrada.y;
    // Mira hacia quien llega: la entrada «mira» a grados desde el norte; Poncho se vuelve hacia el lado contrario.
    let yawObjetivo = -(useMundo.getState().entradaGrados * Math.PI) / 180;
    let pose: PoseNombre = "reposo";
    let avance = 0;

    if (polilinea && estado !== "inactiva") {
      if (rutaVivo.version !== version) {
        rutaVivo.version = version;
        rutaVivo.s = 0;
      }
      if (estado === "caminando") {
        avance = VEL_PASEO * velocidad * dt;
        rutaVivo.s = Math.min(polilinea.largo, rutaVivo.s + avance);
        if (rutaVivo.s >= polilinea.largo - 0.01) useRuta.getState().llegar();
      }
      const p = polilinea.puntoEn(rutaVivo.s);
      x = p.x;
      y = p.y;
      yawObjetivo = Math.PI / 2 - polilinea.rumboEn(rutaVivo.s);
      pose = estado === "caminando" ? "caminar" : estado === "llegada" ? "festejar" : "reposo";
      rutaVivo.activa = true;
    } else {
      rutaVivo.activa = false;
      rutaVivo.s = 0;
      pose = m.t % 18 < 3.2 ? "saludar" : "reposo";
    }

    if (Number.isNaN(m.yaw)) m.yaw = yawObjetivo;
    let d = yawObjetivo - m.yaw;
    d = ((((d + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    m.yaw += d * (1 - Math.exp(-dt * 9));
    m.fase += (avance / ZANCADA_UNIDADES) * 2 * Math.PI;

    g.position.set(x, 0, y);
    g.rotation.y = m.yaw;
    rutaVivo.x = x;
    rutaVivo.y = y;
    rutaVivo.ang = Math.PI / 2 - m.yaw;
    if (inst) aplicarPose(inst.huesos, suavizado, { pose, t: m.t, fase: m.fase }, dt, inst.cadera0);

    const globo = registroEtiquetas.get("globo");
    if (globo) {
      globo.x = x;
      globo.y = y;
      globo.z = ALTO_PONCHO + 14;
    }
  });

  return <group ref={grupo}>{inst ? <primitive object={inst.raiz} /> : fallo ? <PonchoSprite /> : null}</group>;
}
