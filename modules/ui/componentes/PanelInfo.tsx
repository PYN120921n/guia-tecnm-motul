"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { Entidad } from "@/modules/datos";
import { useMundo } from "@/modules/escena/mundo";
import type { EstadoSeleccion } from "@/modules/escena/seleccion";
import { useEscena } from "@/modules/escena/store";
import { construirPanel, type AccionPanel, type Bloque, type IdBoton } from "@/modules/panel/vista";
import { useAcciones } from "../acciones";
import { btn } from "../estilos";
import { IconoCerrar } from "./Iconos";
import { PonchoAvatar } from "./PonchoAvatar";

type Destino = Pick<Entidad, "cat" | "codigo">;

/** Entidad a la que se puede guiar según lo seleccionado. */
function destinoDeSeleccion(s: EstadoSeleccion): Destino | null {
  if (s.tipo === "edificio" && s.edificio) return { cat: "edificio", codigo: s.edificio };
  if (s.tipo === "espacio" && s.espacio) return { cat: "espacio", codigo: s.espacio };
  if (s.tipo === "persona" && s.persona) return { cat: "profesor", codigo: s.persona };
  if (s.tipo === "carrera" && s.carrera) return { cat: "carrera", codigo: s.carrera };
  if (s.tipo === "extra" && s.extra) return { cat: "extraescolar", codigo: s.extra };
  return null;
}

function abrirAccion(a: AccionPanel): void {
  const e = useEscena.getState();
  if (a.tipo === "edificio") e.seleccionarEdificio(a.codigo);
  else if (a.tipo === "espacio") e.seleccionarEspacio(a.codigo);
  else if (a.tipo === "persona") e.seleccionarPersona(a.codigo);
  else e.seleccionarCarrera(a.codigo);
}

function Ejemplo() {
  const t = useTranslations("Panel");
  return (
    <span title={t("ejemploAyuda")} className="ml-2 inline-block rounded bg-oro-vivo/25 px-1.5 py-px align-middle text-[10px] font-bold tracking-wide text-oro-claro">
      {t("ejemplo")}
    </span>
  );
}

function Pisos({ pisos, actual }: { pisos: number; actual: number }) {
  const t = useTranslations("Panel.pisos");
  const opciones = [
    { v: 0, texto: t("todas") },
    ...Array.from({ length: pisos }, (_, i) => ({ v: i + 1, texto: pisos === 2 ? (i === 0 ? t("baja") : t("alta")) : t("n", { n: i + 1 }) })),
  ];
  return (
    <div role="group" aria-label={t("titulo")} className="mt-3 flex overflow-hidden rounded-lg ring-1 ring-tinta-3">
      {opciones.map((o) => (
        <button
          key={o.v}
          type="button"
          aria-pressed={actual === o.v}
          onClick={() => useEscena.getState().fijarPiso(o.v)}
          className={`flex-1 px-2 py-2 text-sm font-bold ${actual === o.v ? "bg-oro-vivo text-tinta" : "bg-tinta-2 text-papel hover:bg-tinta-3"}`}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
}

function Bloques({ bloques, puedeLlegar, alLlegar }: { bloques: Bloque[]; puedeLlegar: boolean; alLlegar: () => void }) {
  const t = useTranslations("Panel");

  const pulsar = (id: IdBoton) => {
    const e = useEscena.getState();
    const s = e.seleccion;
    if (id === "llegar") alLlegar();
    else if (id === "interior" && s.edificio) e.alternarInterior(s.edificio);
    else if (id === "cerrarInterior") e.cerrarInterior();
    else if (id === "recorrido" && s.carrera) e.iniciarRecorrido(s.carrera);
    else if (id === "detenerRecorrido") e.detenerRecorrido();
  };

  return (
    <div className="space-y-2">
      {bloques.map((b, i) => {
        switch (b.tipo) {
          case "parrafo":
            return (
              <p key={i} className="text-[15px] leading-relaxed text-papel/95">
                {b.texto}
              </p>
            );
          case "dato":
            return (
              <dl key={i} className="flex gap-3 text-sm">
                <dt className="w-28 shrink-0 text-gris-claro">{t(`etiquetas.${b.etiqueta}`)}</dt>
                <dd className="min-w-0 flex-1 font-bold">{b.valor}</dd>
              </dl>
            );
          case "seccion":
            return (
              <h3 key={i} className="pt-2 text-xs font-bold uppercase tracking-wider text-oro-claro">
                {t(`etiquetas.${b.etiqueta}`)}
                {b.ejemplo ? <Ejemplo /> : null}
              </h3>
            );
          case "vinetas":
            return (
              <ul key={i} className="list-disc space-y-1 pl-5 text-[15px] marker:text-oro-vivo">
                {b.items.map((it, k) => (
                  <li key={k}>{it}</li>
                ))}
              </ul>
            );
          case "horario":
            return (
              <div key={i} className="rounded-lg bg-tinta-2 px-3 py-2 text-sm">
                {b.lineas.map((l, k) => (
                  <p key={k}>{l}</p>
                ))}
                {b.ejemplo ? <Ejemplo /> : null}
              </div>
            );
          case "filas":
            return (
              <ul key={i} className="space-y-1.5">
                {b.filas.map((f, k) => (
                  <li key={k}>
                    <button type="button" onClick={() => abrirAccion(f.accion)} className="flex w-full items-stretch gap-3 rounded-lg bg-tinta-2 px-3 py-2 text-left hover:bg-tinta-3">
                      <span className="w-1.5 shrink-0 rounded-full" style={{ backgroundColor: f.color }} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{f.titulo}</span>
                        <span className="block truncate text-xs text-gris-claro">{f.detalle}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            );
          case "pisos":
            return <Pisos key={i} pisos={b.pisos} actual={b.actual} />;
          case "boton": {
            const habilitado = b.id === "llegar" ? puedeLlegar : b.habilitado;
            return (
              <button
                key={i}
                type="button"
                disabled={!habilitado}
                onClick={() => pulsar(b.id)}
                className={`${b.id === "llegar" || b.id === "interior" ? btn.primario : btn.oscuro} mt-2 w-full`}
              >
                {t(`botones.${b.id}`)}
              </button>
            );
          }
        }
      })}
    </div>
  );
}

/** Panel de información de lo seleccionado (derecha en escritorio; hoja inferior en celulares). */
export function PanelInfo() {
  const t = useTranslations("Panel");
  const idx = useEscena((s) => s.idx);
  const seleccion = useEscena((s) => s.seleccion);
  const hayTour = useEscena((s) => s.tour !== null);
  const hayGrafo = useMundo((s) => s.grafo.nodos.size > 0);
  const { guiarAEntidad } = useAcciones();
  const vm = useMemo(() => (idx ? construirPanel(seleccion, idx, hayTour) : null), [idx, seleccion, hayTour]);
  if (!vm) return null;

  const destino = destinoDeSeleccion(seleccion);
  return (
    <aside
      aria-label={vm.titulo}
      className="absolute bottom-3 right-3 top-[84px] z-20 flex w-[min(400px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-tinta-3 bg-tinta/[0.97] text-papel shadow-2xl max-md:inset-x-0 max-md:bottom-0 max-md:left-0 max-md:right-0 max-md:top-auto max-md:max-h-[62dvh] max-md:w-full max-md:rounded-b-none"
    >
      <header className="relative flex items-start gap-3 border-b-4 px-4 pb-3 pt-4" style={{ borderColor: vm.colorTag }}>
        <div className="min-w-0 flex-1 pr-10">
          <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-bold text-white" style={{ backgroundColor: vm.colorTag }}>
            {t(`tags.${vm.tag}`)}
          </span>
          {vm.ejemplo ? <Ejemplo /> : null}
          <h2 className="mt-1.5 text-[23px] font-bold leading-tight text-oro-claro">{vm.titulo}</h2>
          {vm.subtitulo ? <p className="mt-0.5 text-sm text-gris-claro">{vm.subtitulo}</p> : null}
        </div>
        <PonchoAvatar pose={vm.pose} className="h-24 w-auto shrink-0 object-contain max-md:hidden" />
        <button type="button" onClick={() => useEscena.getState().limpiar()} aria-label={t("cerrar")} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-lg bg-tinta-2 text-papel hover:bg-tinta-3">
          <IconoCerrar className="h-4 w-4" />
        </button>
      </header>
      <div className="scroll-fino min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <Bloques bloques={vm.bloques} puedeLlegar={hayGrafo && destino !== null} alLlegar={() => destino && guiarAEntidad(destino)} />
      </div>
    </aside>
  );
}
