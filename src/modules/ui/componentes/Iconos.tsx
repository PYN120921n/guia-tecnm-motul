import type { ReactNode } from "react";

interface P {
  className?: string;
}

function Icono({ className = "h-5 w-5", children }: P & { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

export const IconoLupa = (p: P) => (
  <Icono {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Icono>
);
export const IconoCubo = (p: P) => (
  <Icono {...p}>
    <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
    <path d="M4 7.5 12 12l8-4.5M12 12v9" />
  </Icono>
);
export const IconoAerea = (p: P) => (
  <Icono {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
    <path d="M3.5 12h17M12 3.5v17" />
  </Icono>
);
export const IconoPerfil = (p: P) => (
  <Icono {...p}>
    <path d="M3 20h18" />
    <path d="M5 20V11l4-2v11M11 20V6l5 2v12M18 20v-7h2v7" />
  </Icono>
);
export const IconoEtiqueta = (p: P) => (
  <Icono {...p}>
    <path d="M3 12V4h8l9.5 9.5a1.5 1.5 0 0 1 0 2.1l-4.9 4.9a1.5 1.5 0 0 1-2.1 0L3 12Z" />
    <circle cx="7.5" cy="8.5" r="1.2" />
  </Icono>
);
export const IconoMapa = (p: P) => (
  <Icono {...p}>
    <path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2-6-2ZM9 4v14M15 6v14" />
  </Icono>
);
export const IconoCasa = (p: P) => (
  <Icono {...p}>
    <path d="m3 11 9-7.5 9 7.5M5.5 9.5V20h13V9.5M10 20v-6h4v6" />
  </Icono>
);
export const IconoMas = (p: P) => (
  <Icono {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icono>
);
export const IconoMenos = (p: P) => (
  <Icono {...p}>
    <path d="M5 12h14" />
  </Icono>
);
export const IconoCerrar = (p: P) => (
  <Icono {...p}>
    <path d="m6 6 12 12M18 6 6 18" />
  </Icono>
);
export const IconoPlay = (p: P) => (
  <Icono {...p}>
    <path d="M7 4.5v15l12-7.5-12-7.5Z" fill="currentColor" />
  </Icono>
);
export const IconoPausa = (p: P) => (
  <Icono {...p}>
    <path d="M8 5v14M16 5v14" strokeWidth={3.2} />
  </Icono>
);
export const IconoRepetir = (p: P) => (
  <Icono {...p}>
    <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5" />
  </Icono>
);
export const IconoSeguir = (p: P) => (
  <Icono {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
  </Icono>
);
export const IconoInfo = (p: P) => (
  <Icono {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </Icono>
);
export const IconoPlanta = (p: P) => (
  <Icono {...p}>
    <path d="m12 3 9 5-9 5-9-5 9-5ZM3 13l9 5 9-5" />
  </Icono>
);
