"use client";

import { memo, useMemo, type ReactNode } from "react";
import type { Arbol, Arista, Indices, Nodo } from "@/modules/datos";
import { segmentosDeCaminos } from "@/modules/escena/caminos";
import { esZona } from "@/modules/escena/zonas";

interface Props {
  idx: Indices;
  arboles: readonly Arbol[];
  nodos: readonly Nodo[];
  aristas: readonly Arista[];
  /** Mostrar el nombre de cada edificio y zona (plano grande). */
  etiquetas?: boolean;
  resaltado?: string | null;
  onElegir?: (codigo: string) => void;
  nombreEntrada?: string;
  className?: string;
  titulo: string;
  children?: ReactNode;
}

const puntos = (poligono: ReadonlyArray<readonly [number, number]>) => poligono.map((p) => `${p[0]},${p[1]}`).join(" ");

/** Plano vectorial del campus generado desde los datos (sirve de minimapa y de «croquis plano»). */
export const PlanoSvg = memo(function PlanoSvg({ idx, arboles, nodos, aristas, etiquetas = false, resaltado = null, onElegir, nombreEntrada, className, titulo, children }: Props) {
  const W = idx.mapaAncho;
  const H = idx.mapaAlto;
  const caminos = useMemo(() => segmentosDeCaminos(nodos, aristas), [nodos, aristas]);
  const zonas = idx.edificios.filter((b) => esZona(b));
  const edificios = idx.edificios.filter((b) => !esZona(b));
  const tam = Math.max(W, H) / 1600;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={titulo} preserveAspectRatio="xMidYMid meet">
      <title>{titulo}</title>
      <rect width={W} height={H} fill="#F4F0E2" />
      <g stroke="#DAD5C2" strokeWidth={11 * tam} strokeLinecap="round" fill="none">
        {caminos.map(([x0, y0, x1, y1], i) => (
          <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} />
        ))}
      </g>
      <g>
        {zonas.map((b) => (
          <polygon
            key={b.codigo}
            points={puntos(b.poligono)}
            fill={b.color}
            fillOpacity={0.9}
            stroke={resaltado === b.codigo ? "#D6AE3A" : "#FFFFFF"}
            strokeWidth={resaltado === b.codigo ? 4 * tam : 1.5 * tam}
            onClick={onElegir ? () => onElegir(b.codigo) : undefined}
            style={onElegir ? { cursor: "pointer" } : undefined}
          />
        ))}
      </g>
      <g fill="#7BA864" fillOpacity={0.85}>
        {arboles.map((a) => (
          <circle key={a.id} cx={a.x} cy={a.y} r={Math.max(3, a.r * 0.8)} />
        ))}
      </g>
      <g strokeLinejoin="round">
        {edificios.map((b) => {
          const sel = resaltado === b.codigo;
          return (
            <polygon
              key={b.codigo}
              points={puntos(b.poligono)}
              fill={b.color}
              stroke={sel ? "#D6AE3A" : "#4A4129"}
              strokeWidth={(sel ? 5 : 1.6) * tam}
              onClick={onElegir ? () => onElegir(b.codigo) : undefined}
              onKeyDown={onElegir ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onElegir(b.codigo)) : undefined}
              role={onElegir ? "button" : undefined}
              tabIndex={onElegir ? 0 : undefined}
              aria-label={onElegir ? b.nombre : undefined}
              style={onElegir ? { cursor: "pointer" } : undefined}
            />
          );
        })}
      </g>
      {etiquetas ? (
        <g fontFamily="Lato, system-ui, sans-serif" fontWeight={700} textAnchor="middle" fontSize={15 * tam} pointerEvents="none">
          {idx.edificios.map((b) => (
            <text key={b.codigo} x={b.cx} y={b.cy + 5 * tam} fill="#221E14" stroke="#FAF6EA" strokeWidth={4 * tam} paintOrder="stroke">
              {b.nombre}
            </text>
          ))}
        </g>
      ) : null}
      {idx.entrada ? (
        <g pointerEvents="none">
          <circle cx={idx.entrada.x} cy={idx.entrada.y} r={9 * tam} fill="#D6AE3A" stroke="#221E14" strokeWidth={3 * tam} />
          {etiquetas && nombreEntrada ? (
            <text x={idx.entrada.x} y={idx.entrada.y + 26 * tam} textAnchor="middle" fontSize={15 * tam} fontWeight={700} fill="#221E14" stroke="#FAF6EA" strokeWidth={4 * tam} paintOrder="stroke" fontFamily="Lato, system-ui, sans-serif">
              {nombreEntrada}
            </text>
          ) : null}
        </g>
      ) : null}
      {children}
    </svg>
  );
});
