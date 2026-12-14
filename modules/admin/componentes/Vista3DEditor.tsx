"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { construirIndices } from "@/modules/datos";
import { derivarMundo, useMundo } from "@/modules/escena/mundo";
import { useEscena } from "@/modules/escena/store";
import { useEditor } from "../store";

const EscenaCanvas = dynamic(() => import("@/modules/escena/componentes/EscenaCanvas"), { ssr: false });

/** Vista previa 3D en vivo del mapa que se está editando (se actualiza al dejar de editar ~0.3 s). */
export function Vista3DEditor({ sobreCroquis }: { sobreCroquis: boolean }) {
  const doc = useEditor((s) => s.doc);
  const croquis = useEditor((s) => s.croquis);
  const seleccionado = useEditor((s) => (s.seleccion.tipo === "edificio" ? s.seleccion.codigo : null));
  const [diferido, setDiferido] = useState(doc);

  useEffect(() => {
    const t = window.setTimeout(() => setDiferido(doc), 300);
    return () => window.clearTimeout(t);
  }, [doc]);

  const idx = useMemo(
    () => (diferido ? construirIndices(diferido, { ancho: diferido.campus.mapa_ancho, alto: diferido.campus.mapa_alto }) : null),
    [diferido],
  );

  useEffect(() => {
    if (!diferido || !idx) return;
    useMundo.getState().cargar(derivarMundo(diferido, {}, "editor"));
    useEscena.getState().cargar(idx);
  }, [diferido, idx]);

  const listo = useEscena((s) => idx !== null && s.idx === idx);

  // Un clic en la vista 3D selecciona el edificio también en el plano.
  useEffect(
    () =>
      useEscena.subscribe((s, previo) => {
        if (s.seleccion.edificio && s.seleccion.edificio !== previo.seleccion.edificio) {
          useEditor.getState().seleccionar({ tipo: "edificio", codigo: s.seleccion.edificio });
        }
      }),
    [],
  );

  // Y al revés: lo seleccionado en el plano se resalta en 3D (sin mover la cámara).
  useEffect(() => {
    useEscena.setState((s) => ({ seleccion: { ...s.seleccion, resaltados: seleccionado ? [seleccionado] : [] } }));
  }, [seleccionado, idx, listo]);

  if (!idx || !listo) return <div className="grid h-full place-items-center bg-tinta text-gris-claro">Preparando la vista 3D…</div>;
  return (
    <EscenaCanvas
      idx={idx}
      textoArco={`BIENVENIDO · ${(diferido?.campus.nombre_corto ?? "").toUpperCase()}`}
      textoEntrada="Entrada principal"
      croquisUrl={sobreCroquis ? (croquis?.url ?? null) : null}
      teclado={false}
    />
  );
}
