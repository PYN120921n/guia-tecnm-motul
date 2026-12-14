"use client";

import { memo, useCallback, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import type { Indices } from "@/modules/datos";
import { useDialogo } from "@/modules/dialogo/store";
import { useRuta } from "@/modules/ruta/store";
import { useUi } from "@/modules/ui/store";
import { registroEtiquetas } from "../etiquetas-registro";
import { zPlanta } from "../interior";
import { useEscena } from "../store";
import { esZona } from "../zonas";

interface DefEtiqueta {
  id: string;
  texto: string;
  x: number;
  y: number;
  z: number;
  clase: string;
  /** Código del edificio o espacio al que pertenece (para marcarla como activa). */
  codigo: string | null;
  tipo: "edificio" | "espacio" | "entrada";
}

function construirDefs(idx: Indices, abierto: string | null, pisoVista: number, textoEntrada: string): DefEtiqueta[] {
  const defs: DefEtiqueta[] = [];
  for (const b of idx.edificios) {
    if (b.codigo === abierto) continue;
    const zona = esZona(b);
    defs.push({
      id: `e:${b.codigo}`,
      texto: b.nombre,
      x: b.cx,
      y: b.cy,
      z: zona ? 4 : b.alto + 8,
      clase: zona ? "etiqueta etiqueta-zona" : "etiqueta",
      codigo: b.codigo,
      tipo: "edificio",
    });
  }
  if (idx.entrada) {
    defs.push({ id: "entrada", texto: textoEntrada, x: idx.entrada.x, y: idx.entrada.y, z: 66, clase: "etiqueta etiqueta-entrada", codigo: null, tipo: "entrada" });
  }
  if (abierto) {
    const b = idx.edificioPorCodigo.get(abierto);
    for (const e of b?.espacios ?? []) {
      if (!e.rect) continue;
      if (pisoVista !== 0 && pisoVista !== e.piso) continue;
      defs.push({
        id: `s:${e.codigo}`,
        texto: e.etiqueta || e.nombre,
        x: e.cxm,
        y: e.cym,
        z: zPlanta(e.piso, 1, pisoVista) + 15,
        clase: "etiqueta etiqueta-espacio",
        codigo: e.codigo,
        tipo: "espacio",
      });
    }
  }
  return defs;
}

const Etiqueta = memo(function Etiqueta({ def, activa }: { def: DefEtiqueta; activa: boolean }) {
  const ref = useCallback(
    (el: HTMLSpanElement | null) => {
      if (!el) return;
      registroEtiquetas.set(def.id, { el, x: def.x, y: def.y, z: def.z });
      return () => {
        registroEtiquetas.delete(def.id);
      };
    },
    [def],
  );
  return (
    <span ref={ref} className={activa ? `${def.clase} etiqueta-activa` : def.clase}>
      {def.texto}
    </span>
  );
});

/** Capa DOM con las etiquetas de edificios, zonas, entrada y espacios; el proyector las coloca cada cuadro. */
export function EtiquetasCapa({ idx, textoEntrada }: { idx: Indices; textoEntrada: string }) {
  const mostrar = useUi((s) => s.etiquetas);
  const abierto = useEscena((s) => s.seleccion.abierto);
  const pisoVista = useEscena((s) => s.seleccion.pisoVista);
  const edificioSel = useEscena((s) => s.seleccion.edificio);
  const espacioSel = useEscena((s) => s.seleccion.espacio);
  const destino = useRuta((s) => s.plan?.destino.edificio.codigo ?? null);
  const defs = useMemo(() => construirDefs(idx, abierto, pisoVista, textoEntrada), [idx, abierto, pisoVista, textoEntrada]);

  return (
    <>
      {mostrar ? (
        <div className="etiquetas-capa" aria-hidden="true">
          {defs.map((d) => (
            <Etiqueta
              key={d.id}
              def={d}
              activa={d.tipo === "espacio" ? d.codigo === espacioSel : d.tipo === "edificio" && (d.codigo === edificioSel || d.codigo === destino)}
            />
          ))}
        </div>
      ) : null}
      <div className="etiquetas-capa" aria-live="polite">
        <GloboPoncho />
      </div>
    </>
  );
}

/** Globo de diálogo de Poncho: PonchoEscena actualiza su posición (entrada «globo» del registro) en cada cuadro. */
function GloboPoncho() {
  const texto = useDialogo((s) => s.texto);
  const id = useDialogo((s) => s.id);
  const ref = useCallback((el: HTMLSpanElement | null) => {
    if (!el) return;
    registroEtiquetas.set("globo", { el, x: -9999, y: -9999, z: 0 });
    return () => {
      registroEtiquetas.delete("globo");
    };
  }, []);
  if (!texto) return null;
  return (
    <span key={id} ref={ref} className="etiqueta etiqueta-globo" role="status">
      {texto}
    </span>
  );
}

/** Proyecta cada etiqueta a pantalla (dentro del Canvas, un paso por cuadro, sin renderizados de React). */
export function ProyectorEtiquetas() {
  const v = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size }) => {
    for (const e of registroEtiquetas.values()) {
      v.set(e.x, e.z, e.y).project(camera);
      const dentro = v.z > -1 && v.z < 1 && Math.abs(v.x) <= 1.25 && Math.abs(v.y) <= 1.25;
      if (!dentro) {
        if (e.el.dataset["visible"] !== "0") e.el.dataset["visible"] = "0";
        continue;
      }
      const px = (v.x * 0.5 + 0.5) * size.width;
      const py = (-v.y * 0.5 + 0.5) * size.height;
      const t = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
      if (t !== e.ultimo) {
        e.el.style.transform = t;
        e.el.style.zIndex = String(Math.round((1 - v.z) * 5000));
        e.ultimo = t;
      }
      if (e.el.dataset["visible"] !== "1") e.el.dataset["visible"] = "1";
    }
  });
  return null;
}
