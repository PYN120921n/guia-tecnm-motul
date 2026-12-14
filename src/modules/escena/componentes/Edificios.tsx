"use client";

/* eslint-disable react-hooks/immutability -- los objetos de Three (materiales, texturas, cámara) se animan a propósito dentro de useFrame, fuera del ciclo de render de React */
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, LineBasicMaterial, MeshBasicMaterial, MeshLambertMaterial, type Group, type LineLoop, type Mesh, type Texture } from "three";
import { PISO_ALTO, BSP_MARGEN, colorTipo } from "@/modules/config";
import type { EdificioIdx, EspacioIdx, Indices } from "@/modules/datos";
import { useRuta } from "@/modules/ruta/store";
import { useUi } from "@/modules/ui/store";
import { amortiguar } from "../animacion";
import { aperturas } from "../aperturas";
import { alturaMuroPlanta, alturaMuros, alturaTabique, alturaTecho, opacidadTecho, zPlanta } from "../interior";
import { anguloAristaCercana, construirParapeto, construirParedes, construirTapa, contorno } from "../paredes";
import { useEscena } from "../store";
import { crearFachada } from "../texturas";
import { esZona } from "../zonas";
import { manejadoresEdificio, manejadoresEspacio } from "./entrada";
import { aBufferGeometry, lineaCerrada } from "./geometrias";
import { raycastNormal, sinRaycast } from "./raycast";

const ORO = new Color("#D6AE3A");
const BLANCO = new Color("#ffffff");
const APAGADO = new Color("#B8BBAE");

/** Altura de la losa de la planta baja sobre el suelo de la maqueta. */
const Y0 = 0.6;

/** ¿Hay una ruta activa que debe atenuar los demás edificios (modo «Búsqueda dirigida»)? */
function destinoAtenuando(): string | null {
  if (useUi.getState().modo !== "dirigida") return null;
  const { plan, estado } = useRuta.getState();
  return plan && estado !== "inactiva" ? plan.destino.edificio.codigo : null;
}

function EdificioMesh({ b, fachada }: { b: EdificioIdx; fachada: Texture }) {
  const abierto = useEscena((s) => s.seleccion.abierto === b.codigo);
  const grupoTecho = useRef<Group>(null);
  const muros = useRef<Mesh>(null);
  const puerta = useRef<Mesh>(null);
  const linea = useRef<LineLoop>(null);
  const anim = useRef({ ap: 0, res: 0, aten: 0 });

  const geos = useMemo(
    () => ({
      muros: aBufferGeometry(construirParedes(b.poligono, b.alto, b.orient, PISO_ALTO)),
      tapa: aBufferGeometry(construirTapa(b.poligono, 0)),
      parapeto: aBufferGeometry(construirParapeto(b.poligono, 0.12, b.orient, 1.3)),
      linea: lineaCerrada(contorno(b.poligono, 0.45)),
    }),
    [b.poligono, b.alto, b.orient],
  );
  useEffect(
    () => () => {
      Object.values(geos).forEach((g) => g.dispose());
    },
    [geos],
  );

  const base = useMemo(() => new Color(b.color), [b.color]);
  const mats = useMemo(
    () => ({
      muro: new MeshLambertMaterial({ map: fachada, color: base.clone() }),
      techo: new MeshLambertMaterial({ color: base.clone().lerp(BLANCO, 0.1), transparent: true }),
      parapeto: new MeshLambertMaterial({ color: "#F2EEE2", transparent: true }),
      linea: new LineBasicMaterial({ color: ORO, transparent: true, opacity: 0 }),
      puerta: new MeshLambertMaterial({ color: "#5A4631" }),
    }),
    [fachada, base],
  );
  useEffect(
    () => () => {
      Object.values(mats).forEach((m) => m.dispose());
    },
    [mats],
  );

  const ang = useMemo(() => anguloAristaCercana(b.poligono, b.puerta_x, b.puerta_y), [b.poligono, b.puerta_x, b.puerta_y]);
  const altoPuerta = Math.min(11, Math.max(4, b.alto * 0.5));
  const techoBase = useMemo(() => base.clone().lerp(BLANCO, 0.1), [base]);

  useFrame((_, dt) => {
    const a = anim.current;
    const { seleccion, hover } = useEscena.getState();
    const objetivoAp = seleccion.abierto === b.codigo ? 1 : 0;
    a.ap = amortiguar(a.ap, objetivoAp, 5.5, dt);
    if (Math.abs(a.ap - objetivoAp) < 0.002) a.ap = objetivoAp;
    aperturas.set(b.codigo, a.ap);

    const sel = seleccion.edificio === b.codigo || seleccion.resaltados.includes(b.codigo);
    const hov = hover?.tipo === "edificio" && hover.codigo === b.codigo;
    a.res = amortiguar(a.res, sel ? 1 : hov ? 0.55 : 0, 10, dt);

    const destino = destinoAtenuando();
    a.aten = amortiguar(a.aten, destino !== null && destino !== b.codigo ? 1 : 0, 6, dt);

    const h = alturaMuros(b.alto, a.ap);
    if (muros.current) muros.current.scale.y = Math.max(h / Math.max(b.alto, 0.001), 0.0001);
    if (grupoTecho.current) grupoTecho.current.position.y = alturaTecho(b.alto, a.ap);
    const op = opacidadTecho(a.ap);
    mats.techo.opacity = op;
    mats.parapeto.opacity = op;
    mats.techo.visible = op > 0.01;
    mats.parapeto.visible = op > 0.01;
    mats.muro.color.copy(base).lerp(APAGADO, a.aten * 0.6);
    mats.techo.color.copy(techoBase).lerp(APAGADO, a.aten * 0.6);
    mats.muro.emissive.copy(ORO).multiplyScalar(0.22 * a.res);
    mats.techo.emissive.copy(ORO).multiplyScalar(0.22 * a.res);
    mats.linea.opacity = Math.min(1, a.res * 1.4);
    if (linea.current) linea.current.visible = a.res > 0.03;
    if (puerta.current) puerta.current.visible = a.ap < 0.4;
  });

  const rc = abierto ? sinRaycast : raycastNormal;
  return (
    <group {...manejadoresEdificio(b.codigo, b.nombre)}>
      <mesh ref={muros} geometry={geos.muros} material={mats.muro} raycast={rc} />
      <group ref={grupoTecho} position={[0, b.alto, 0]}>
        <mesh geometry={geos.tapa} material={mats.techo} raycast={rc} />
        <mesh geometry={geos.parapeto} material={mats.parapeto} raycast={rc} />
        <lineLoop ref={linea} geometry={geos.linea} material={mats.linea} visible={false} raycast={sinRaycast} />
      </group>
      <mesh ref={puerta} position={[b.puerta_x, altoPuerta / 2, b.puerta_y]} rotation={[0, -ang, 0]} material={mats.puerta} raycast={rc}>
        <boxGeometry args={[8, altoPuerta, 1.8]} />
      </mesh>
    </group>
  );
}

/** Zona plana (cancha, estacionamiento, plaza, jardín): el dibujo está en el suelo; esta malla solo capta clics y resalta. */
function ZonaMesh({ b }: { b: EdificioIdx }) {
  const geo = useMemo(() => aBufferGeometry(construirTapa(b.poligono, 0.25)), [b.poligono]);
  const lin = useMemo(() => lineaCerrada(contorno(b.poligono, 0.5)), [b.poligono]);
  const mat = useMemo(() => new MeshBasicMaterial({ color: ORO, transparent: true, opacity: 0, depthWrite: false }), []);
  const matLinea = useMemo(() => new LineBasicMaterial({ color: ORO, transparent: true, opacity: 0 }), []);
  const res = useRef(0);
  useEffect(
    () => () => {
      geo.dispose();
      lin.dispose();
      mat.dispose();
      matLinea.dispose();
    },
    [geo, lin, mat, matLinea],
  );

  useFrame((_, dt) => {
    const { seleccion, hover } = useEscena.getState();
    const sel = seleccion.edificio === b.codigo || seleccion.resaltados.includes(b.codigo);
    const hov = hover?.tipo === "edificio" && hover.codigo === b.codigo;
    res.current = amortiguar(res.current, sel ? 1 : hov ? 0.5 : 0, 10, dt);
    mat.opacity = 0.34 * res.current;
    matLinea.opacity = Math.min(1, res.current * 1.3);
  });

  return (
    <group {...manejadoresEdificio(b.codigo, b.nombre)}>
      <mesh geometry={geo} material={mat} />
      <lineLoop geometry={lin} material={matLinea} raycast={sinRaycast} />
    </group>
  );
}

/** Un espacio del interior: baldosa de color por tipo con tabiques bajos; resalta al pasar o seleccionar. */
function EspacioMesh({ e }: { e: EspacioIdx }) {
  const r = e.rect!;
  const color = colorTipo(e.tipo);
  const mat = useMemo(() => new MeshLambertMaterial({ color }), [color]);
  const matMuro = useMemo(() => new MeshLambertMaterial({ color: new Color(color).multiplyScalar(0.8) }), [color]);
  const muros = useRef<Array<Mesh | null>>([]);
  const res = useRef(0);
  useEffect(
    () => () => {
      mat.dispose();
      matMuro.dispose();
    },
    [mat, matMuro],
  );

  useFrame((_, dt) => {
    const { seleccion, hover } = useEscena.getState();
    const sel = seleccion.espacio === e.codigo;
    const hov = hover?.tipo === "espacio" && hover.codigo === e.codigo;
    res.current = amortiguar(res.current, sel ? 1 : hov ? 0.6 : 0, 12, dt);
    mat.emissive.copy(ORO).multiplyScalar(0.42 * res.current);
    matMuro.emissive.copy(ORO).multiplyScalar(0.3 * res.current);
    const h = Math.max(alturaTabique(aperturas.get(e.edificio.codigo) ?? 0), 0.001);
    for (const m of muros.current) {
      if (!m) continue;
      m.scale.y = h;
      m.position.y = Y0 + 1 + h / 2;
    }
  });

  const w = r.x1 - r.x0;
  const d = r.y1 - r.y0;
  const cx = (r.x0 + r.x1) / 2;
  const cy = (r.y0 + r.y1) / 2;
  const t = 0.9;
  const lados: Array<[number, number, number, number]> = [
    [cx, r.y0 + t / 2, w, t],
    [cx, r.y1 - t / 2, w, t],
    [r.x0 + t / 2, cy, t, d - 2 * t],
    [r.x1 - t / 2, cy, t, d - 2 * t],
  ];
  return (
    <group {...manejadoresEspacio(e.codigo, e.nombre)}>
      <mesh position={[cx, Y0 + 0.5, cy]} material={mat}>
        <boxGeometry args={[w, 1, d]} />
      </mesh>
      {lados.map(([x, y, sx, sz], i) => (
        <mesh
          key={i}
          ref={(m) => {
            muros.current[i] = m;
          }}
          position={[x, Y0 + 1.5, y]}
          material={matMuro}
        >
          <boxGeometry args={[sx, 1, sz]} />
        </mesh>
      ))}
    </group>
  );
}

function PlantaInterior({ b, piso }: { b: EdificioIdx; piso: number }) {
  const pisoVista = useEscena((s) => s.seleccion.pisoVista);
  const grupo = useRef<Group>(null);
  const perimetro = useRef<Array<Mesh | null>>([]);
  const losa = useMemo(() => new MeshLambertMaterial({ color: "#E8E4D8" }), []);
  const muro = useMemo(() => new MeshLambertMaterial({ color: new Color(b.color).lerp(BLANCO, 0.25) }), [b.color]);
  useEffect(
    () => () => {
      losa.dispose();
      muro.dispose();
    },
    [losa, muro],
  );

  useFrame(() => {
    const ap = aperturas.get(b.codigo) ?? 0;
    if (grupo.current) grupo.current.position.y = zPlanta(piso, ap, pisoVista);
    const h = Math.max(alturaMuroPlanta(ap), 0.001);
    for (const m of perimetro.current) {
      if (!m) continue;
      m.scale.y = h;
      m.position.y = Y0 + h / 2;
    }
  });

  const w = b.maxX - b.minX;
  const d = b.maxY - b.minY;
  const t = BSP_MARGEN;
  const lados: Array<[number, number, number, number]> = [
    [b.cx, b.minY + t / 2, w, t],
    [b.cx, b.maxY - t / 2, w, t],
    [b.minX + t / 2, (b.minY + b.maxY) / 2, t, d - 2 * t],
    [b.maxX - t / 2, (b.minY + b.maxY) / 2, t, d - 2 * t],
  ];
  const espacios = b.espacios.filter((e) => e.piso === piso && e.rect);
  const cxl = (b.minX + b.maxX) / 2;
  const cyl = (b.minY + b.maxY) / 2;
  return (
    <group ref={grupo} visible={pisoVista === 0 || pisoVista === piso}>
      <mesh position={[cxl, Y0 - 0.7, cyl]} material={losa} {...manejadoresEdificio(b.codigo, b.nombre)}>
        <boxGeometry args={[w, 1.4, d]} />
      </mesh>
      {lados.map(([x, y, sx, sz], i) => (
        <mesh
          key={i}
          ref={(m) => {
            perimetro.current[i] = m;
          }}
          position={[x, Y0, y]}
          material={muro}
          raycast={sinRaycast}
        >
          <boxGeometry args={[sx, 1, sz]} />
        </mesh>
      ))}
      {espacios.map((e) => (
        <EspacioMesh key={e.codigo} e={e} />
      ))}
    </group>
  );
}

function InteriorEdificio({ b }: { b: EdificioIdx }) {
  return (
    <>
      {Array.from({ length: Math.max(1, b.pisos) }, (_, i) => (
        <PlantaInterior key={i + 1} b={b} piso={i + 1} />
      ))}
    </>
  );
}

/** Todos los edificios y zonas de la maqueta, más el interior del edificio abierto. */
export function Edificios({ idx }: { idx: Indices }) {
  const fachada = useMemo(() => crearFachada(), []);
  useEffect(() => () => fachada.dispose(), [fachada]);
  const abierto = useEscena((s) => s.seleccion.abierto);
  const ed = abierto ? idx.edificioPorCodigo.get(abierto) : undefined;
  return (
    <>
      {idx.edificios.map((b) => (esZona(b) ? <ZonaMesh key={b.codigo} b={b} /> : <EdificioMesh key={b.codigo} b={b} fachada={fachada} />))}
      {ed && ed.tieneInterior ? <InteriorEdificio key={ed.codigo} b={ed} /> : null}
    </>
  );
}
