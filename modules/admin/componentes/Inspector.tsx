"use client";

import { useState, type ReactNode } from "react";
import { PISO_ALTO, TIPOS_ESPACIO_CONOCIDOS } from "@/modules/config";
import type { Edificio } from "@/modules/datos";
import { esRectangulo, leerEstilo } from "@/modules/datos";
import { tipoZona } from "@/modules/escena/zonas";
import { btn } from "@/modules/ui/estilos";
import {
  actualizarArbol, actualizarEdificio, actualizarEspacio, agregarEspacio, aplicarCalibracion, borrarArboles, borrarEdificio, borrarEspacio, borrarNodo,
  duplicarEdificio, escalarEdificio, fijarDimensiones, fijarEstilo, fijarOrientacionEntrada, forestarPoligono, rotarEdificio,
} from "../edicion";
import { COLORES_EDIFICIO, TIPOS_EDIFICIO } from "../presets";
import { useEditor, type Doc } from "../store";

const entrada = "w-full rounded-md border border-gris-claro bg-white px-2 py-1.5 text-sm text-tinta focus:border-oro-profundo focus:outline-none";

function Campo({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-0.5 block font-bold text-tinta-2">{etiqueta}</span>
      {children}
    </label>
  );
}

/** Texto que se confirma al salir del campo o con Enter (así deshacer no se llena de una entrada por letra). */
function CampoTexto({ valor, onCommit, multilinea = false, lista, maxLength }: { valor: string; onCommit: (v: string) => void; multilinea?: boolean; lista?: string; maxLength?: number }) {
  const [v, setV] = useState(valor);
  const [previo, setPrevio] = useState(valor);
  if (valor !== previo) {
    setPrevio(valor);
    setV(valor);
  }
  const confirmar = () => v !== valor && onCommit(v);
  return multilinea ? (
    <textarea value={v} rows={3} maxLength={maxLength} onChange={(e) => setV(e.target.value)} onBlur={confirmar} className={entrada} />
  ) : (
    <input
      value={v}
      list={lista}
      maxLength={maxLength}
      onChange={(e) => setV(e.target.value)}
      onBlur={confirmar}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className={entrada}
    />
  );
}

function CampoNumero({ valor, min, max, paso = 1, onCommit }: { valor: number; min: number; max: number; paso?: number; onCommit: (n: number) => void }) {
  const [v, setV] = useState(String(valor));
  const [previo, setPrevio] = useState(valor);
  if (valor !== previo) {
    setPrevio(valor);
    setV(String(valor));
  }
  const confirmar = () => {
    const n = Number(v);
    if (Number.isFinite(n) && n !== valor) onCommit(Math.min(max, Math.max(min, n)));
    else setV(String(valor));
  };
  return <input type="number" value={v} min={min} max={max} step={paso} onChange={(e) => setV(e.target.value)} onBlur={confirmar} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} className={entrada} />;
}

const aplicar = (f: (d: Doc) => Doc) => useEditor.getState().aplicar(f);

function InspectorEdificio({ e, doc }: { e: Edificio; doc: Doc }) {
  const zona = e.es_zona;
  const espacios = doc.espacios.filter((x) => x.edificio_codigo === e.codigo);
  const rect = esRectangulo(e.poligono);
  const cambiar = (p: Partial<Edificio>) => aplicar((d) => actualizarEdificio(d, e.codigo, p));
  const eliminar = () => {
    aplicar((d) => borrarEdificio(d, e.codigo));
    useEditor.getState().seleccionar({ tipo: "ninguna" });
  };

  return (
    <div className="space-y-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-gris">{zona ? `Zona · ${tipoZona(e)}` : "Edificio"} · {e.codigo}</p>
        <h3 className="text-lg font-bold text-oro-profundo">{e.nombre}</h3>
      </div>
      <Campo etiqueta="Nombre">
        <CampoTexto valor={e.nombre} maxLength={80} onCommit={(v) => v.trim() && cambiar({ nombre: v.trim() })} />
      </Campo>
      <Campo etiqueta="Tipo">
        <CampoTexto valor={e.tipo} lista="tipos-edificio" maxLength={40} onCommit={(v) => cambiar({ tipo: v.trim() })} />
        <datalist id="tipos-edificio">
          {TIPOS_EDIFICIO.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </Campo>
      <Campo etiqueta="Subtítulo (opcional)">
        <CampoTexto valor={e.subtitulo} maxLength={120} onCommit={(v) => cambiar({ subtitulo: v })} />
      </Campo>

      <div className="grid grid-cols-2 gap-2">
        <Campo etiqueta="Plantas">
          <CampoNumero valor={Math.max(e.pisos, zona ? 0 : 1)} min={zona ? 0 : 1} max={8} onCommit={(n) => cambiar({ pisos: n, alto: zona ? e.alto : Math.max(e.alto, n * PISO_ALTO) })} />
        </Campo>
        <Campo etiqueta="Alto (u)">
          <CampoNumero valor={e.alto} min={0} max={160} onCommit={(n) => cambiar({ alto: n })} />
        </Campo>
      </div>
      <label className="block text-sm">
        <span className="sr-only">Alto</span>
        <input
          type="range"
          min={0}
          max={120}
          value={Math.min(120, e.alto)}
          onPointerDown={() => useEditor.getState().punto()}
          onChange={(ev) => useEditor.getState().ajustar((d) => actualizarEdificio(d, e.codigo, { alto: Number(ev.target.value) }))}
          className="w-full accent-oro-profundo"
        />
        <span className="text-xs text-gris">0 = zona plana (cancha, estacionamiento, plaza, jardín). Cada planta ≈ {PISO_ALTO} u.</span>
      </label>

      <div>
        <span className="mb-1 block text-sm font-bold text-tinta-2">Color</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {COLORES_EDIFICIO.map((c) => (
            <button key={c} type="button" aria-label={`Color ${c}`} onClick={() => cambiar({ color: c })} className={`h-7 w-7 rounded-md border-2 ${e.color.toLowerCase() === c.toLowerCase() ? "border-tinta" : "border-white shadow ring-1 ring-gris-claro"}`} style={{ backgroundColor: c }} />
          ))}
          <input type="color" aria-label="Elegir otro color" value={e.color} onChange={(ev) => useEditor.getState().ajustar((d) => actualizarEdificio(d, e.codigo, { color: ev.target.value.toUpperCase() }))} onPointerDown={() => useEditor.getState().punto()} className="h-7 w-9 cursor-pointer rounded border border-gris-claro bg-white" />
        </div>
      </div>

      <Campo etiqueta="Descripción">
        <CampoTexto valor={e.descripcion} multilinea maxLength={600} onCommit={(v) => cambiar({ descripcion: v })} />
      </Campo>
      <Campo etiqueta="Horario">
        <CampoTexto valor={e.horario} maxLength={120} onCommit={(v) => cambiar({ horario: v })} />
      </Campo>

      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={btn.claro} onClick={() => aplicar((d) => rotarEdificio(d, e.codigo, -Math.PI / 12))}>
          ↺ 15°
        </button>
        <button type="button" className={btn.claro} onClick={() => aplicar((d) => rotarEdificio(d, e.codigo, Math.PI / 12))}>
          ↻ 15°
        </button>
        <button type="button" className={btn.claro} onClick={() => aplicar((d) => escalarEdificio(d, e.codigo, 0.9))}>
          − 10 %
        </button>
        <button type="button" className={btn.claro} onClick={() => aplicar((d) => escalarEdificio(d, e.codigo, 1.1))}>
          + 10 %
        </button>
        <button type="button" className={btn.claro} onClick={() => useEditor.getState().setHerramienta("puerta")}>
          Mover puerta
        </button>
        <button
          type="button"
          className={btn.claro}
          onClick={() => {
            const r = duplicarEdificio(doc, e.codigo);
            if (r) {
              aplicar(() => r.doc);
              useEditor.getState().seleccionar({ tipo: "edificio", codigo: r.codigo });
            }
          }}
        >
          Duplicar
        </button>
        {zona ? (
          <button type="button" className={btn.claro} onClick={() => aplicar((d) => forestarPoligono(d, e.poligono, 26, 11, e.codigo.length * 17 + d.arboles.length))}>
            Plantar árboles
          </button>
        ) : null}
        <button type="button" className={`${btn.claro} text-rojo`} onClick={eliminar}>
          Eliminar
        </button>
      </div>

      {!zona ? (
        <section className="space-y-2 rounded-lg bg-arena/50 p-2.5">
          <h4 className="text-sm font-bold">Espacios (aulas, laboratorios, oficinas)</h4>
          {!rect ? <p className="text-xs text-gris">El interior solo se puede abrir en edificios rectangulares ({e.poligono.length} vértices ahora).</p> : null}
          <ul className="space-y-1.5">
            {espacios.map((s) => (
              <li key={s.codigo} className="grid grid-cols-[1fr_auto] gap-1.5 rounded-md bg-white p-1.5">
                <CampoTexto valor={s.nombre} maxLength={80} onCommit={(v) => v.trim() && aplicar((d) => actualizarEspacio(d, s.codigo, { nombre: v.trim(), etiqueta: v.trim().slice(0, 18) }))} />
                <button type="button" aria-label={`Eliminar ${s.nombre}`} onClick={() => aplicar((d) => borrarEspacio(d, s.codigo))} className={`${btn.compacto} text-rojo`}>
                  ✕
                </button>
                <div className="col-span-2 flex gap-1.5 text-xs">
                  <select value={s.tipo} onChange={(ev) => aplicar((d) => actualizarEspacio(d, s.codigo, { tipo: ev.target.value }))} className={`${entrada} py-1`}>
                    {[...new Set([...TIPOS_ESPACIO_CONOCIDOS, s.tipo])].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  {e.pisos > 1 ? (
                    <select value={s.piso} onChange={(ev) => aplicar((d) => actualizarEspacio(d, s.codigo, { piso: Number(ev.target.value) }))} className={`${entrada} w-28 py-1`}>
                      {Array.from({ length: e.pisos }, (_, i) => (
                        <option key={i + 1} value={i + 1}>
                          Planta {i + 1}
                        </option>
                      ))}
                    </select>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
          <button type="button" className={btn.claro} onClick={() => aplicar((d) => agregarEspacio(d, e.codigo, 1, "Aula nueva", "Aula").doc)}>
            + Agregar espacio
          </button>
        </section>
      ) : null}
    </div>
  );
}

function InspectorMapa({ doc }: { doc: Doc }) {
  const estilo = leerEstilo(doc.textos);
  const entrada0 = doc.puntos_salida.find((p) => p.tipo === "entrada");
  return (
    <div className="space-y-3">
      <h3 className="text-lg font-bold text-oro-profundo">Mapa</h3>
      <Campo etiqueta="Nombre del campus">
        <CampoTexto valor={doc.campus.nombre} maxLength={120} onCommit={(v) => v.trim() && aplicar((d) => ({ ...d, campus: { ...d.campus, nombre: v.trim() } }))} />
      </Campo>
      <Campo etiqueta="Nombre corto">
        <CampoTexto valor={doc.campus.nombre_corto} maxLength={40} onCommit={(v) => v.trim() && aplicar((d) => ({ ...d, campus: { ...d.campus, nombre_corto: v.trim() } }))} />
      </Campo>
      <div className="grid grid-cols-2 gap-2">
        <Campo etiqueta="Ancho (u)">
          <CampoNumero valor={doc.campus.mapa_ancho} min={200} max={6000} onCommit={(n) => aplicar((d) => fijarDimensiones(d, n, d.campus.mapa_alto))} />
        </Campo>
        <Campo etiqueta="Alto (u)">
          <CampoNumero valor={doc.campus.mapa_alto} min={200} max={6000} onCommit={(n) => aplicar((d) => fijarDimensiones(d, d.campus.mapa_ancho, n))} />
        </Campo>
      </div>
      <Campo etiqueta="Metros por unidad">
        <CampoNumero valor={doc.campus.metros_por_unidad} min={0.01} max={10} paso={0.01} onCommit={(n) => aplicar((d) => aplicarCalibracion(d, 1, n))} />
      </Campo>
      <p className="-mt-2 text-xs text-gris">Con la herramienta «Medir» (M) puedes calibrar la escala tocando dos puntos con una distancia real conocida.</p>
      {entrada0 ? (
        <label className="block text-sm">
          <span className="mb-0.5 block font-bold text-tinta-2">Orientación de la entrada: {Math.round(entrada0.orientacion)}°</span>
          <input type="range" min={0} max={359} value={Math.round(entrada0.orientacion)} onPointerDown={() => useEditor.getState().punto()} onChange={(ev) => useEditor.getState().ajustar((d) => fijarOrientacionEntrada(d, Number(ev.target.value)))} className="w-full accent-oro-profundo" />
          <span className="text-xs text-gris">0° = la entrada mira al norte (arriba del plano). El arco y Poncho se orientan con ella.</span>
        </label>
      ) : (
        <p className="rounded-md bg-oro-claro/40 p-2 text-sm">Aún no hay entrada: usa la herramienta «Entrada» (N) o «Reparar» y se crea una.</p>
      )}
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={estilo.caminosDesdeGrafo} onChange={(e) => aplicar((d) => fijarEstilo(d, e.target.checked))} className="mt-1 h-4 w-4 accent-oro-profundo" />
        <span>
          Dibujar los caminos del suelo con la red de rutas
          <span className="block text-xs text-gris">Desactívalo solo si el mapa usa la capa de caminos original.</span>
        </span>
      </label>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-lg bg-arena/50 p-2.5 text-sm">
        <dt>Edificios y zonas</dt>
        <dd className="text-right font-bold">{doc.edificios.length}</dd>
        <dt>Espacios</dt>
        <dd className="text-right font-bold">{doc.espacios.length}</dd>
        <dt>Árboles</dt>
        <dd className="text-right font-bold">{doc.arboles.length}</dd>
        <dt>Nodos / caminos</dt>
        <dd className="text-right font-bold">
          {doc.grafo.nodos.length} / {doc.grafo.aristas.length}
        </dd>
      </dl>
      <details className="text-sm">
        <summary className="cursor-pointer font-bold text-oro-profundo">Atajos del plano</summary>
        <ul className="mt-1 space-y-0.5 text-gris">
          <li>V seleccionar · R rectángulo · P polígono (doble clic cierra)</li>
          <li>W varita mágica · T árbol · X borrar árboles</li>
          <li>C camino · D puerta · N entrada · M medir</li>
          <li>Espacio + arrastrar: mover el plano · rueda: zoom · F encuadrar</li>
          <li>G rejilla · Supr borrar · Ctrl+Z / Ctrl+Y deshacer / rehacer</li>
        </ul>
      </details>
    </div>
  );
}

export function Inspector() {
  const doc = useEditor((s) => s.doc);
  const sel = useEditor((s) => s.seleccion);
  if (!doc) return null;

  if (sel.tipo === "edificio") {
    const e = doc.edificios.find((x) => x.codigo === sel.codigo);
    if (e) return <InspectorEdificio e={e} doc={doc} />;
  }
  if (sel.tipo === "arbol") {
    const a = doc.arboles.find((x) => x.id === sel.id);
    if (a) {
      return (
        <div className="space-y-3">
          <h3 className="text-lg font-bold text-oro-profundo">Árbol</h3>
          <label className="block text-sm">
            <span className="font-bold">Tamaño: {a.r}</span>
            <input type="range" min={3} max={24} step={0.5} value={a.r} onPointerDown={() => useEditor.getState().punto()} onChange={(ev) => useEditor.getState().ajustar((d) => actualizarArbol(d, a.id, { r: Number(ev.target.value) }))} className="w-full accent-oro-profundo" />
          </label>
          <button
            type="button"
            className={`${btn.claro} text-rojo`}
            onClick={() => {
              aplicar((d) => borrarArboles(d, new Set([a.id])));
              useEditor.getState().seleccionar({ tipo: "ninguna" });
            }}
          >
            Eliminar árbol
          </button>
        </div>
      );
    }
  }
  if (sel.tipo === "nodo") {
    const n = doc.grafo.nodos.find((x) => x.id === sel.id);
    if (n) {
      const protegido = n.tipo === "puerta" || n.tipo === "entrada";
      return (
        <div className="space-y-3">
          <h3 className="text-lg font-bold text-oro-profundo">Nodo de camino</h3>
          <p className="text-sm text-gris">
            Tipo: <b>{n.tipo}</b>
            {n.edificio_codigo ? ` · puerta de ${doc.edificios.find((e) => e.codigo === n.edificio_codigo)?.nombre ?? n.edificio_codigo}` : ""}
          </p>
          {protegido ? (
            <p className="text-xs text-gris">Las puertas y la entrada se mueven con las herramientas «Puerta» y «Entrada».</p>
          ) : (
            <button
              type="button"
              className={`${btn.claro} text-rojo`}
              onClick={() => {
                aplicar((d) => borrarNodo(d, n.id));
                useEditor.getState().seleccionar({ tipo: "ninguna" });
              }}
            >
              Eliminar nodo
            </button>
          )}
        </div>
      );
    }
  }
  return <InspectorMapa doc={doc} />;
}
