"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { camaraApi } from "@/modules/camara/api";
import { posicionOjo } from "@/modules/camara/orbital";
import { useMundo } from "@/modules/escena/mundo";
import { useEscena } from "@/modules/escena/store";
import { useRuta } from "@/modules/ruta/store";
import { PlanoSvg } from "./PlanoSvg";

/** Minimapa (abajo a la izquierda): plano del campus, vista actual de la cámara y lugar seleccionado; un toque mueve la vista. */
export function Minimapa() {
  const t = useTranslations("Guia");
  const idx = useEscena((s) => s.idx);
  const seleccion = useEscena((s) => s.seleccion.edificio);
  const destino = useRuta((s) => s.plan?.destino ?? null);
  const arboles = useMundo((s) => s.arboles);
  const nodos = useMundo((s) => s.nodos);
  const aristas = useMundo((s) => s.aristas);
  const objetivo = useRef<SVGCircleElement>(null);
  const rayo = useRef<SVGLineElement>(null);

  useEffect(() => {
    let raf = 0;
    const paso = () => {
      const c = camaraApi.actual?.estado();
      if (c && objetivo.current && rayo.current) {
        const o = posicionOjo(c);
        objetivo.current.setAttribute("cx", String(c.objX));
        objetivo.current.setAttribute("cy", String(c.objY));
        rayo.current.setAttribute("x1", String(o.x));
        rayo.current.setAttribute("y1", String(o.y));
        rayo.current.setAttribute("x2", String(c.objX));
        rayo.current.setAttribute("y2", String(c.objY));
      }
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!idx) return null;
  const marcado = seleccion ? idx.edificioPorCodigo.get(seleccion) : null;
  const punto = destino ? { x: destino.x, y: destino.y } : marcado ? { x: marcado.cx, y: marcado.cy } : null;

  const mover = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * idx.mapaAncho;
    const y = ((e.clientY - r.top) / r.height) * idx.mapaAlto;
    camaraApi.actual?.irA(x, y);
  };

  return (
    <div
      className="absolute bottom-3 left-3 z-20 hidden w-[290px] overflow-hidden rounded-xl border-4 border-tinta bg-papel shadow-xl md:block"
      style={{ aspectRatio: `${idx.mapaAncho} / ${idx.mapaAlto}` }}
    >
      <div role="button" tabIndex={0} aria-label={t("minimapaIr")} onPointerDown={mover} onKeyDown={(e) => e.key === "Enter" && camaraApi.actual?.vista("general")} className="h-full w-full cursor-crosshair">
        <PlanoSvg idx={idx} arboles={arboles} nodos={nodos} aristas={aristas} titulo={t("minimapa")} className="h-full w-full">
          {punto ? <circle cx={punto.x} cy={punto.y} r={15} fill="#D6AE3A" stroke="#221E14" strokeWidth={4} /> : null}
          <line ref={rayo} stroke="#221E14" strokeWidth={3} strokeDasharray="8 6" opacity={0.7} />
          <circle ref={objetivo} r={17} fill="#FFFFFF" fillOpacity={0.35} stroke="#221E14" strokeWidth={5} />
        </PlanoSvg>
      </div>
    </div>
  );
}
