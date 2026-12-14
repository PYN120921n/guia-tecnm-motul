"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MapaPublicadoSchema, validarContenido, hayErrores, type Hallazgo } from "@/modules/datos";
import type { FuenteMapa } from "@/modules/escena/mundo";
import { cargarMapa } from "@/lib/mapa/cliente";
import { Link } from "@/i18n/navigation";
import { btn } from "@/modules/ui/estilos";
import { aplicarCalibracion, borrarArboles, borrarEdificio, borrarNodo, repararDocumento } from "../edicion";
import { borrarBorrador, descargarJson, guardarBorrador, leerBorrador } from "../almacen-local";
import { PRESETS } from "../presets";
import { useEditor, type Herramienta } from "../store";
import { useCroquis } from "../useCroquis";
import { Inspector } from "./Inspector";
import { LienzoEditor } from "./LienzoEditor";
import { PanelCroquis } from "./PanelCroquis";
import { Vista3DEditor } from "./Vista3DEditor";

const HERRAMIENTAS: Array<{ id: Herramienta; nombre: string; tecla: string; ayuda: string }> = [
  { id: "seleccionar", nombre: "Seleccionar", tecla: "V", ayuda: "Clic para elegir; arrastra para mover; arrastra las asas para cambiar la forma; el punto medio de un lado agrega un vértice." },
  { id: "rectangulo", nombre: "Rectángulo", tecla: "R", ayuda: "Arrastra para crear un edificio o zona rectangular (Shift = cuadrado). Elige el tipo en «Crear como»." },
  { id: "poligono", nombre: "Polígono", tecla: "P", ayuda: "Clic en cada esquina; doble clic, Enter o clic en el primer punto para cerrar. Retroceso quita el último punto." },
  { id: "varita", nombre: "Varita", tecla: "W", ayuda: "Clic dentro de un edificio del croquis para trazar su forma automáticamente (necesita un croquis)." },
  { id: "arbol", nombre: "Árboles", tecla: "T", ayuda: "Clic o arrastra para plantar árboles." },
  { id: "borrar_arboles", nombre: "Borrar árboles", tecla: "X", ayuda: "Arrastra sobre los árboles para quitarlos." },
  { id: "camino", nombre: "Caminos", tecla: "C", ayuda: "Clic para poner nodos conectados; el camino sigue hasta Enter, Esc o doble clic. Clic sobre un nodo existente para unir." },
  { id: "puerta", nombre: "Puerta", tecla: "D", ayuda: "Clic en el borde de un edificio para fijar su puerta (se conecta al camino más cercano)." },
  { id: "entrada", nombre: "Entrada", tecla: "N", ayuda: "Clic para colocar la entrada principal del campus." },
  { id: "medir", nombre: "Medir", tecla: "M", ayuda: "Dos clics sobre una distancia conocida para calibrar la escala en metros." },
];

type Sesion = { modo: "abierto" | "protegido" | "deshabilitado"; almacen: "supabase" | "archivo" };

/** Editor del mapa: plano 2D con herramientas, vista 3D en vivo, croquis, validación y publicación. */
export function Editor({ sesion, alSalir }: { sesion: Sesion; alSalir: () => void }) {
  const doc = useEditor((s) => s.doc);
  const herramienta = useEditor((s) => s.herramienta);
  const presetId = useEditor((s) => s.presetId);
  const rejilla = useEditor((s) => s.rejilla);
  const sucio = useEditor((s) => s.sucio);
  const puedeDeshacer = useEditor((s) => s.pasado.length > 0);
  const puedeRehacer = useEditor((s) => s.futuro.length > 0);
  const croquisActivo = useEditor((s) => s.croquis !== null);
  const fuente = useEditor((s) => s.fuente);

  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mostrar3D, setMostrar3D] = useState(true);
  const [sueloCroquis, setSueloCroquis] = useState(false);
  const [hallazgos, setHallazgos] = useState<Hallazgo[] | null>(null);
  const [publicando, setPublicando] = useState(false);
  const [medida, setMedida] = useState<number | null>(null);
  const [metrosMedida, setMetrosMedida] = useState("");
  const [borrador, setBorrador] = useState<{ guardado: number } | null>(null);
  const [radioArbol, setRadioArbol] = useState(11);
  const encuadrarRef = useRef<(() => void) | null>(null);
  const temporizador = useRef<number | undefined>(undefined);

  const avisar = useCallback((t: string) => {
    setAviso(t);
    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(() => setAviso(null), 7000);
  }, []);
  const croquis = useCroquis(avisar);

  // Carga inicial: el mapa publicado; si hay un borrador local, se ofrece retomarlo.
  useEffect(() => {
    let vivo = true;
    cargarMapa()
      .then((r) => {
        if (!vivo) return;
        useEditor.getState().cargar(r.mapa, r.fuente as FuenteMapa);
        const previo = leerBorrador();
        if (previo) setBorrador({ guardado: previo.guardado });
      })
      .catch(() => vivo && setError("No se pudo cargar el mapa. Recarga la página."));
    return () => {
      vivo = false;
    };
  }, []);

  // Autoguardado del borrador en este navegador.
  useEffect(() => {
    if (!doc || !sucio) return;
    const t = window.setTimeout(() => guardarBorrador(doc), 900);
    return () => window.clearTimeout(t);
  }, [doc, sucio]);

  // Supr / Retroceso eliminan lo seleccionado (el lienzo avisa con un evento).
  useEffect(() => {
    const borrar = () => {
      const st = useEditor.getState();
      const s = st.seleccion;
      if (s.tipo === "edificio") st.aplicar((d) => borrarEdificio(d, s.codigo));
      else if (s.tipo === "arbol") st.aplicar((d) => borrarArboles(d, new Set([s.id])));
      else if (s.tipo === "nodo") st.aplicar((d) => borrarNodo(d, s.id));
      else return;
      st.seleccionar({ tipo: "ninguna" });
    };
    document.addEventListener("editor:borrar", borrar);
    return () => document.removeEventListener("editor:borrar", borrar);
  }, []);

  // Avisar antes de cerrar la pestaña con cambios sin publicar.
  useEffect(() => {
    const antes = (e: BeforeUnloadEvent) => {
      if (useEditor.getState().sucio) e.preventDefault();
    };
    window.addEventListener("beforeunload", antes);
    return () => window.removeEventListener("beforeunload", antes);
  }, []);

  const validar = useCallback((): Hallazgo[] => {
    const d = useEditor.getState().doc;
    const h = d ? validarContenido(d) : [];
    setHallazgos(h);
    return h;
  }, []);

  const reparar = useCallback(() => {
    const st = useEditor.getState();
    if (!st.doc) return null;
    const r = repararDocumento(st.doc);
    if (r.cambios.length > 0) st.aplicar(() => r.doc);
    return r.cambios;
  }, []);

  const publicar = async () => {
    const st = useEditor.getState();
    if (!st.doc) return;
    setError(null);
    const cambios = reparar();
    const actual = useEditor.getState().doc!;
    const h = validarContenido(actual);
    setHallazgos(h);
    if (hayErrores(h)) {
      setError("Hay errores que impiden publicar; revisa la lista de abajo.");
      return;
    }
    setPublicando(true);
    try {
      const r = await fetch("/api/admin/publicar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mapa: actual }) });
      const j = (await r.json().catch(() => ({}))) as { error?: string; almacen?: string; version?: number };
      if (!r.ok) {
        setError(j.error ?? `No se pudo publicar (${r.status}).`);
        return;
      }
      st.marcarPublicado();
      borrarBorrador();
      setBorrador(null);
      avisar(`Publicado (versión ${j.version ?? "?"}, ${j.almacen === "supabase" ? "Supabase" : "archivo del servidor"}).${cambios && cambios.length ? ` Se repararon ${cambios.length} detalles automáticamente.` : ""}`);
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setPublicando(false);
    }
  };

  const importar = async (archivo: File) => {
    try {
      const r = MapaPublicadoSchema.safeParse(JSON.parse(await archivo.text()));
      if (!r.success) {
        setError("Ese archivo no es un mapa válido.");
        return;
      }
      useEditor.getState().cargar(r.data, "editor");
      useEditor.setState({ sucio: true });
      avisar("Mapa importado. Revísalo y publícalo cuando estés listo.");
    } catch {
      setError("No pude leer ese archivo JSON.");
    }
  };

  const restaurar = async () => {
    if (!window.confirm("¿Volver al mapa de demostración original? Se descarta el mapa publicado desde el administrador.")) return;
    const r = await fetch("/api/admin/publicar", { method: "DELETE" });
    if (!r.ok) {
      setError(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "No se pudo restaurar.");
      return;
    }
    const m = await cargarMapa();
    useEditor.getState().cargar(m.mapa, m.fuente);
    borrarBorrador();
    avisar("Mapa de demostración restaurado.");
  };

  if (error && !doc) return <p role="alert" className="p-8 text-rojo">{error}</p>;
  if (!doc) return <p className="p-8 text-gris">Cargando el mapa…</p>;

  const ayuda = HERRAMIENTAS.find((h) => h.id === herramienta)?.ayuda ?? "";
  const errores = hallazgos?.filter((h) => h.severidad === "error") ?? [];
  const avisos = hallazgos?.filter((h) => h.severidad !== "error") ?? [];

  return (
    <div className="sobre-claro flex h-dvh flex-col bg-papel text-tinta">
      <header className="flex flex-wrap items-center gap-2 border-b-[3px] border-oro bg-tinta px-3 py-2 text-papel">
        <h1 className="mr-2 text-lg font-bold">
          Administración <span className="text-oro-claro">· editor del mapa</span>
        </h1>
        <button type="button" className={btn.compacto + " bg-tinta-2 hover:bg-tinta-3"} disabled={!puedeDeshacer} onClick={() => useEditor.getState().deshacer()} title="Deshacer (Ctrl+Z)">
          ↶ Deshacer
        </button>
        <button type="button" className={btn.compacto + " bg-tinta-2 hover:bg-tinta-3"} disabled={!puedeRehacer} onClick={() => useEditor.getState().rehacer()} title="Rehacer (Ctrl+Y)">
          ↷ Rehacer
        </button>
        <span className="mx-1 hidden h-5 w-px bg-tinta-3 sm:block" />
        <button type="button" className={btn.compacto + " bg-tinta-2 hover:bg-tinta-3"} onClick={() => descargarJson(doc)}>
          Exportar JSON
        </button>
        <label className={btn.compacto + " cursor-pointer bg-tinta-2 hover:bg-tinta-3"}>
          Importar JSON
          <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importar(f); e.target.value = ""; }} />
        </label>
        {sesion.almacen === "archivo" && fuente === "archivo" ? (
          <button type="button" className={btn.compacto + " bg-tinta-2 hover:bg-tinta-3"} onClick={() => void restaurar()}>
            Restaurar demostración
          </button>
        ) : null}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <span className="hidden text-xs text-gris-claro md:inline">{sucio ? "Cambios sin publicar · borrador guardado en este navegador" : "Sin cambios pendientes"}</span>
          <button type="button" className={btn.compacto + " bg-tinta-2 hover:bg-tinta-3"} onClick={() => { validar(); }}>
            Validar
          </button>
          <button type="button" className={btn.compacto + " bg-oro-vivo text-tinta hover:bg-oro-claro"} onClick={() => void publicar()} disabled={publicando}>
            {publicando ? "Publicando…" : "Publicar"}
          </button>
          <Link href="/" className={btn.compacto + " bg-tinta-2 hover:bg-tinta-3"}>
            Ver la guía
          </Link>
          {sesion.modo === "protegido" ? (
            <button type="button" className={btn.compacto + " bg-rojo text-white"} onClick={alSalir}>
              Salir
            </button>
          ) : null}
        </div>
      </header>

      {sesion.modo === "abierto" ? (
        <p className="bg-oro-claro/60 px-3 py-1 text-center text-xs font-bold text-tinta">
          Modo desarrollo: la administración está abierta. Define ADMIN_PASSWORD en el servidor antes de publicar en producción.
        </p>
      ) : null}
      {borrador ? (
        <div className="flex flex-wrap items-center justify-center gap-3 bg-arena px-3 py-1.5 text-sm">
          Hay un borrador guardado de {new Date(borrador.guardado).toLocaleString()}.
          <button
            type="button"
            className={btn.compacto + " bg-oro-profundo text-white"}
            onClick={() => {
              const b = leerBorrador();
              if (b) {
                useEditor.getState().cargar(b.doc, "editor");
                useEditor.setState({ sucio: true });
              }
              setBorrador(null);
            }}
          >
            Retomarlo
          </button>
          <button type="button" className={btn.compacto + " border border-gris-claro bg-white"} onClick={() => { borrarBorrador(); setBorrador(null); }}>
            Descartarlo
          </button>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="bg-rojo px-3 py-1.5 text-sm font-bold text-white">
          {error}
        </p>
      ) : null}
      {aviso ? (
        <p role="status" className="bg-verde px-3 py-1.5 text-sm font-bold text-white">
          {aviso}
        </p>
      ) : null}

      <div className="flex min-h-0 flex-1">
        <aside className="flex w-[150px] shrink-0 flex-col gap-1 overflow-y-auto border-r border-gris-claro bg-white p-2" aria-label="Herramientas">
          {HERRAMIENTAS.map((h) => (
            <button
              key={h.id}
              type="button"
              aria-pressed={herramienta === h.id}
              onClick={() => useEditor.getState().setHerramienta(h.id)}
              className={`flex min-h-10 items-center justify-between gap-1 rounded-md px-2 text-left text-sm font-bold ${herramienta === h.id ? "bg-oro-vivo text-tinta" : "bg-arena/60 hover:bg-arena"}`}
            >
              {h.nombre}
              <kbd className="rounded bg-white/70 px-1 text-[10px] text-gris">{h.tecla}</kbd>
            </button>
          ))}
          <label className="mt-2 block text-xs font-bold text-tinta-2">
            Crear como
            <select value={presetId} onChange={(e) => useEditor.getState().setPreset(e.target.value)} className="mt-0.5 w-full rounded-md border border-gris-claro bg-white p-1 text-sm font-normal">
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </label>
          {herramienta === "arbol" || herramienta === "borrar_arboles" ? (
            <label className="block text-xs font-bold text-tinta-2">
              Pincel: {radioArbol}
              <input type="range" min={4} max={22} value={radioArbol} onChange={(e) => setRadioArbol(Number(e.target.value))} className="w-full accent-oro-profundo" />
            </label>
          ) : null}
          <label className="mt-1 flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={rejilla} onChange={() => useEditor.getState().alternarRejilla()} className="accent-oro-profundo" />
            Rejilla (G)
          </label>
          <button type="button" className="rounded-md bg-arena/60 px-2 py-1.5 text-left text-sm font-bold hover:bg-arena" onClick={() => encuadrarRef.current?.()}>
            Encuadrar (F)
          </button>
          <label className="mt-1 flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={mostrar3D} onChange={(e) => setMostrar3D(e.target.checked)} className="accent-oro-profundo" />
            Vista 3D
          </label>
          {croquisActivo ? (
            <label className="flex items-center gap-1.5 text-xs">
              <input type="checkbox" checked={sueloCroquis} onChange={(e) => setSueloCroquis(e.target.checked)} className="accent-oro-profundo" />
              3D sobre croquis
            </label>
          ) : null}
        </aside>

        <main className={`grid min-w-0 flex-1 ${mostrar3D ? "grid-rows-2 lg:grid-cols-2 lg:grid-rows-1" : ""}`}>
          <div className="relative min-h-0">
            <LienzoEditor
              imagenCroquis={croquis.imagen}
              candidatos={croquis.candidatos}
              escalaAnalisis={1}
              radioArbol={radioArbol}
              onVarita={croquis.varita}
              onMedida={(u) => setMedida(u)}
              onAviso={avisar}
              encuadrarRef={encuadrarRef}
            />
            <p className="pointer-events-none absolute left-2 right-2 top-2 rounded-md bg-tinta/85 px-3 py-1.5 text-xs text-papel">{ayuda}</p>
          </div>
          {mostrar3D ? (
            <div className="relative min-h-0 border-t border-gris-claro lg:border-l lg:border-t-0">
              <Vista3DEditor sobreCroquis={sueloCroquis} />
            </div>
          ) : null}
        </main>

        <aside className="w-[330px] shrink-0 space-y-4 overflow-y-auto border-l border-gris-claro bg-papel p-3" aria-label="Propiedades">
          <Inspector />
          <PanelCroquis c={croquis} />
          <section className="space-y-2 rounded-xl border border-gris-claro bg-white p-3">
            <h3 className="font-bold text-oro-profundo">Revisión</h3>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn.claro} onClick={() => validar()}>
                Validar
              </button>
              <button
                type="button"
                className={btn.claroPrimario}
                onClick={() => {
                  const c = reparar();
                  validar();
                  avisar(c && c.length > 0 ? `Reparado: ${c.slice(0, 3).join(" ")}${c.length > 3 ? ` (+${c.length - 3} más)` : ""}` : "No había nada que reparar.");
                }}
              >
                Reparar automáticamente
              </button>
            </div>
            {hallazgos ? (
              <div className="space-y-1.5 text-sm">
                <p className="font-bold">
                  {errores.length === 0 ? "Sin errores" : `${errores.length} errores`} · {avisos.length} avisos
                </p>
                <ul className="scroll-fino max-h-56 space-y-1 overflow-y-auto">
                  {[...errores, ...avisos].slice(0, 40).map((h, i) => (
                    <li key={i} className={`rounded-md px-2 py-1 text-xs ${h.severidad === "error" ? "bg-rojo/10 text-rojo" : "bg-oro-claro/40 text-tinta"}`}>
                      <b>{h.severidad === "error" ? "Error" : "Aviso"}:</b> {h.mensaje}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-xs text-gris">«Reparar automáticamente» crea las puertas y conexiones que falten y une los caminos sueltos. «Publicar» lo hace solo antes de enviar.</p>
            )}
          </section>
        </aside>
      </div>

      {medida !== null ? (
        <div role="dialog" aria-label="Calibrar escala" className="fixed inset-0 z-50 grid place-items-center bg-tinta/60 p-4">
          <form
            className="w-full max-w-sm space-y-3 rounded-2xl bg-papel p-5 shadow-2xl"
            onSubmit={(e) => {
              e.preventDefault();
              const m = Number(metrosMedida);
              if (Number.isFinite(m) && m > 0) {
                useEditor.getState().aplicar((d) => aplicarCalibracion(d, medida, m));
                avisar(`Escala calibrada: ${(m / medida).toFixed(3)} m por unidad.`);
              }
              setMedida(null);
              setMetrosMedida("");
            }}
          >
            <h2 className="text-lg font-bold text-oro-profundo">Calibrar la escala</h2>
            <p className="text-sm">Mediste {Math.round(medida)} unidades en el plano. ¿Cuántos metros reales son?</p>
            <input autoFocus type="number" min={0.1} step="any" value={metrosMedida} onChange={(e) => setMetrosMedida(e.target.value)} className="w-full rounded-md border border-gris-claro bg-white px-3 py-2" placeholder="Metros" />
            <div className="flex justify-end gap-2">
              <button type="button" className={btn.claro} onClick={() => { setMedida(null); setMetrosMedida(""); }}>
                Cancelar
              </button>
              <button type="submit" className={btn.claroPrimario}>
                Aplicar
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
