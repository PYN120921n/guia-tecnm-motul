"use client";

import { btn } from "@/modules/ui/estilos";
import { useEditor } from "../store";
import type { EstadoCroquis } from "../useCroquis";

const campo = "w-full accent-oro-profundo";

/** Subir el croquis, usarlo como fondo, trazar con la varita o detectar edificios y árboles automáticamente. */
export function PanelCroquis({ c }: { c: EstadoCroquis }) {
  const croquis = useEditor((s) => s.croquis);
  return (
    <section className="space-y-3 rounded-xl border border-gris-claro bg-white p-3">
      <h3 className="font-bold text-oro-profundo">Croquis del campus</h3>
      <label className={`${btn.claroPrimario} w-full cursor-pointer`}>
        {croquis ? "Cambiar croquis" : "Subir croquis (imagen)"}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void c.cargarArchivo(f);
            e.target.value = "";
          }}
        />
      </label>

      {croquis ? (
        <>
          <div className="space-y-1 text-sm">
            <label className="flex items-center justify-between gap-2">
              <span>Mostrar croquis</span>
              <input type="checkbox" checked={croquis.visible} onChange={(e) => useEditor.getState().parcharCroquis({ visible: e.target.checked })} className="h-4 w-4 accent-oro-profundo" />
            </label>
            <label className="block">
              Opacidad: {Math.round(croquis.opacidad * 100)} %
              <input type="range" min={10} max={100} value={Math.round(croquis.opacidad * 100)} onChange={(e) => useEditor.getState().parcharCroquis({ opacidad: Number(e.target.value) / 100 })} className={campo} />
            </label>
          </div>

          <button type="button" onClick={c.empezarNuevo} className={`${btn.claro} w-full`}>
            Empezar mapa nuevo con este croquis
          </button>
          <p className="text-xs text-gris">Borra los edificios, caminos y árboles actuales y ajusta el mapa a la proporción del croquis. Se puede deshacer.</p>

          <fieldset className="space-y-2 rounded-lg bg-arena/50 p-2.5 text-sm">
            <legend className="px-1 font-bold">Detectar automáticamente</legend>
            <div className="flex gap-3">
              <label className="flex items-center gap-1.5">
                <input type="radio" name="modo-croquis" checked={c.modo === "lineas"} onChange={() => c.setModo("lineas")} className="accent-oro-profundo" />
                Líneas (contornos)
              </label>
              <label className="flex items-center gap-1.5">
                <input type="radio" name="modo-croquis" checked={c.modo === "color"} onChange={() => c.setModo("color")} className="accent-oro-profundo" />
                Colores
              </label>
            </div>
            <label className="block">
              Sensibilidad: {c.sensibilidad}
              <input type="range" min={0} max={100} value={c.sensibilidad} onChange={(e) => c.setSensibilidad(Number(e.target.value))} className={campo} />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={c.detectar} className={btn.claroPrimario}>
                Detectar edificios
              </button>
              <button type="button" onClick={c.arboles} className={btn.claro}>
                Detectar árboles
              </button>
            </div>
            {c.candidatos.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 rounded-md bg-oro-claro/40 p-2">
                <span className="font-bold">{c.candidatos.length} encontrados</span>
                <button type="button" onClick={c.agregarCandidatos} className={btn.claroPrimario}>
                  Agregar todos
                </button>
                <button type="button" onClick={c.descartarCandidatos} className={btn.claro}>
                  Descartar
                </button>
              </div>
            ) : null}
          </fieldset>

          <label className="block text-sm">
            Varita mágica (tecla W) · tolerancia: {c.tolerancia}
            <input type="range" min={4} max={90} value={c.tolerancia} onChange={(e) => c.setTolerancia(Number(e.target.value))} className={campo} />
          </label>
          <p className="text-xs text-gris">Con la varita, un clic dentro de un edificio del croquis traza su forma.</p>
          <button type="button" onClick={c.quitar} className={`${btn.claro} w-full text-rojo`}>
            Quitar croquis
          </button>
        </>
      ) : (
        <p className="text-xs text-gris">Sube una foto o imagen del plano del campus: la verás de fondo para calcar, y podrás detectar edificios y árboles solos.</p>
      )}
    </section>
  );
}
