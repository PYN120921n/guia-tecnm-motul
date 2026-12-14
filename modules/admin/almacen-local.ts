import { MapaPublicadoSchema, type MapaPublicado } from "@/modules/datos";

const CLAVE = "guia3d.borrador.v1";

export interface BorradorLocal {
  doc: MapaPublicado;
  guardado: number;
}

/** Guarda el borrador en el navegador (se pierde si se borran los datos del sitio; publicar o exportar lo asegura). */
export function guardarBorrador(doc: MapaPublicado): boolean {
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify({ doc, guardado: Date.now() }));
    return true;
  } catch {
    return false;
  }
}

export function leerBorrador(): BorradorLocal | null {
  try {
    const texto = window.localStorage.getItem(CLAVE);
    if (!texto) return null;
    const j = JSON.parse(texto) as { doc?: unknown; guardado?: unknown };
    const r = MapaPublicadoSchema.safeParse(j.doc);
    return r.success ? { doc: r.data, guardado: typeof j.guardado === "number" ? j.guardado : 0 } : null;
  } catch {
    return null;
  }
}

export function borrarBorrador(): void {
  try {
    window.localStorage.removeItem(CLAVE);
  } catch {
    // sin almacenamiento: no hay nada que borrar
  }
}

/** Descarga el mapa como archivo JSON. */
export function descargarJson(doc: MapaPublicado, nombre = "mapa.json"): void {
  const blob = new Blob([JSON.stringify(doc, null, 1)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
