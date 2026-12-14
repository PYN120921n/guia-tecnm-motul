"use client";

import { useEffect, useRef } from "react";
import { useEscena } from "@/modules/escena/store";

/** Etiqueta que sigue al puntero mientras pasa sobre un edificio o espacio de la maqueta. */
export function TooltipHover() {
  const hover = useEscena((s) => s.hover);
  const posicion = useRef({ x: -100, y: -100 });
  const elemento = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mover = (e: PointerEvent) => {
      posicion.current = { x: e.clientX, y: e.clientY };
      if (elemento.current) elemento.current.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 18}px)`;
    };
    window.addEventListener("pointermove", mover, { passive: true });
    return () => window.removeEventListener("pointermove", mover);
  }, []);

  if (!hover) return null;
  return (
    <div
      ref={(el) => {
        elemento.current = el;
        if (el) el.style.transform = `translate(${posicion.current.x + 14}px, ${posicion.current.y + 18}px)`;
      }}
      role="tooltip"
      className="pointer-events-none fixed left-0 top-0 z-40 max-w-64 rounded-md bg-tinta/95 px-2.5 py-1 text-sm font-bold text-papel shadow-lg ring-1 ring-oro/60"
    >
      {hover.texto}
    </div>
  );
}
