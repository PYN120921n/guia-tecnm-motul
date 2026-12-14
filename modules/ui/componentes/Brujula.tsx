"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { camaraApi } from "@/modules/camara/api";

/** Brújula: la aguja sigue al giro de la cámara; al tocarla, la vista vuelve a quedar con el norte arriba. */
export function Brujula() {
  const t = useTranslations("Guia");
  const aguja = useRef<SVGGElement>(null);

  useEffect(() => {
    let raf = 0;
    let previo = Number.NaN;
    const paso = () => {
      const c = camaraApi.actual?.estado();
      if (c && aguja.current && c.yaw !== previo) {
        previo = c.yaw;
        aguja.current.style.transform = `rotate(${c.yaw}rad)`;
      }
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <button
      type="button"
      onClick={() => camaraApi.actual?.norte()}
      aria-label={t("norte")}
      title={t("norte")}
      className="relative mt-1 grid h-16 w-16 place-items-center self-start rounded-full bg-tinta text-papel shadow-lg ring-2 ring-tinta-3 hover:ring-oro-vivo"
    >
      <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-xs font-bold text-tinta/80" aria-hidden="true">
        N
      </span>
      <svg viewBox="-32 -32 64 64" className="h-14 w-14" aria-hidden="true">
        <circle r="29" fill="none" stroke="#4A4129" strokeWidth="2" />
        <g ref={aguja} style={{ transformOrigin: "0px 0px" }}>
          <polygon points="0,-25 7,0 -7,0" fill="#D6AE3A" />
          <polygon points="0,25 7,0 -7,0" fill="#FAF6EA" />
          <circle r="2.6" fill="#221E14" />
        </g>
      </svg>
    </button>
  );
}
