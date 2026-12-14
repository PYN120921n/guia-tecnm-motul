"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import { CATEGORIA_COLOR, CATEGORIAS_VISIBLES, type Categoria } from "@/modules/config";
import { buscar, type Entidad } from "@/modules/datos";
import { useEscena } from "@/modules/escena/store";
import { useAcciones } from "../acciones";
import { refBusqueda } from "../foco";
import { useUi } from "../store";
import { IconoCerrar, IconoLupa } from "./Iconos";

/** Buscador con combobox accesible: filtros por tipo, flechas, Enter, Esc y resultados con su categoría. */
export function BarraBusqueda() {
  const t = useTranslations();
  const idx = useEscena((s) => s.idx);
  const consulta = useUi((s) => s.consulta);
  const abierto = useUi((s) => s.abierto);
  const indice = useUi((s) => s.indice);
  const filtros = useUi((s) => s.filtros);
  const incluirProfesores = useUi((s) => s.incluirProfesores);
  const { guiarAEntidad } = useAcciones();
  const idBase = useId();
  const idLista = `${idBase}-lista`;
  const contenedor = useRef<HTMLDivElement>(null);
  const entrada = useRef<HTMLInputElement>(null);

  const resultados = useMemo(
    () => (idx ? buscar(idx.entidades, consulta, { categorias: filtros, max: 8, sinonimos: idx.sinonimos }) : []),
    [idx, consulta, filtros],
  );
  const categoriasFiltro: Categoria[] = useMemo(
    () => (incluirProfesores ? [...CATEGORIAS_VISIBLES, "profesor"] : [...CATEGORIAS_VISIBLES]),
    [incluirProfesores],
  );

  useEffect(() => {
    refBusqueda.actual = entrada.current;
    return () => {
      refBusqueda.actual = null;
    };
  }, []);

  // Cerrar el menú al tocar fuera (funciona con ratón y con dedo).
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => {
      if (!contenedor.current?.contains(e.target as Node)) useUi.getState().setAbierto(false);
    };
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, [abierto]);

  const elegir = (ent: Entidad) => {
    const ui = useUi.getState();
    ui.setConsulta("");
    ui.setAbierto(false);
    entrada.current?.blur();
    if (ui.modo === "dirigida") guiarAEntidad(ent);
    else useEscena.getState().seleccionarEntidad(ent);
  };

  const alTeclear = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const ui = useUi.getState();
    if (e.key === "ArrowDown") {
      e.preventDefault();
      ui.setAbierto(true);
      ui.setIndice(Math.min(indice + 1, Math.max(0, resultados.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      ui.setIndice(Math.max(indice - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const r = resultados[indice];
      if (r) elegir(r.entidad);
    } else if (e.key === "Escape") {
      if (abierto) ui.setAbierto(false);
      else if (consulta) ui.setConsulta("");
      else entrada.current?.blur();
    }
  };

  const hayConsulta = consulta.trim().length > 0;
  return (
    <div ref={contenedor} className="relative w-full" role="search">
      <div className="flex min-h-11 items-center gap-2 rounded-xl bg-arena px-3 text-tinta ring-2 ring-transparent focus-within:ring-oro-vivo sobre-claro">
        <IconoLupa className="h-5 w-5 shrink-0 text-gris" />
        <input
          ref={entrada}
          type="text"
          role="combobox"
          aria-expanded={abierto}
          aria-controls={abierto ? idLista : undefined}
          aria-activedescendant={abierto && resultados[indice] ? `${idBase}-op-${indice}` : undefined}
          aria-autocomplete="list"
          aria-label={t("Guia.buscarEtiqueta")}
          placeholder={t("Guia.buscarPlaceholder")}
          autoComplete="off"
          spellCheck={false}
          value={consulta}
          onChange={(e) => useUi.getState().setConsulta(e.target.value)}
          onFocus={() => useUi.getState().setAbierto(true)}
          onKeyDown={alTeclear}
          className="min-w-0 flex-1 bg-transparent py-2 text-base text-tinta outline-none placeholder:text-gris"
        />
        {hayConsulta ? (
          <button type="button" aria-label={t("Busqueda.limpiar")} onClick={() => { useUi.getState().setConsulta(""); entrada.current?.focus(); }} className="grid h-7 w-7 place-items-center rounded-md text-gris hover:bg-gris-claro/60">
            <IconoCerrar className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {abierto ? (
        <div className="sobre-claro absolute inset-x-0 top-[calc(100%+8px)] z-40 overflow-hidden rounded-2xl bg-papel text-tinta shadow-2xl ring-1 ring-tinta/25">
          <div className="flex flex-wrap items-center gap-1.5 border-b border-gris-claro bg-arena/70 px-3 py-2" role="group" aria-label={t("Busqueda.filtrar")}>
            {categoriasFiltro.map((c) => {
              const activo = filtros.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => useUi.getState().alternarFiltro(c)}
                  style={activo ? { backgroundColor: CATEGORIA_COLOR[c], borderColor: CATEGORIA_COLOR[c] } : { borderColor: CATEGORIA_COLOR[c], color: CATEGORIA_COLOR[c] }}
                  className={`rounded-full border-2 px-2.5 py-0.5 text-xs font-bold ${activo ? "text-white" : "bg-white"}`}
                >
                  {t(`Categorias.${c}`)}
                </button>
              );
            })}
          </div>

          {resultados.length > 0 ? (
            <ul role="listbox" id={idLista} aria-label={t("Guia.buscarEtiqueta")} className="scroll-fino max-h-[min(52dvh,420px)] overflow-y-auto py-1">
              {resultados.map((r, i) => (
                <li
                  key={`${r.entidad.cat}:${r.entidad.codigo}`}
                  id={`${idBase}-op-${i}`}
                  role="option"
                  aria-selected={i === indice}
                  onMouseEnter={() => useUi.getState().setIndice(i)}
                  onClick={() => elegir(r.entidad)}
                  className={`flex cursor-pointer items-center gap-3 px-3 py-2 ${i === indice ? "bg-oro-claro/45" : ""}`}
                >
                  <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: CATEGORIA_COLOR[r.entidad.cat] }} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{r.entidad.titulo}</span>
                    <span className="block truncate text-sm text-gris">{r.entidad.subtitulo}</span>
                  </span>
                  <span className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold text-white" style={{ backgroundColor: CATEGORIA_COLOR[r.entidad.cat] }}>
                    {t(`Categorias.${r.entidad.cat}`)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-3 text-sm text-gris">{hayConsulta ? t("Busqueda.sinResultados", { q: consulta.trim() }) : t("Busqueda.escribe")}</p>
          )}
          <p className="sr-only" aria-live="polite">
            {hayConsulta ? t("Busqueda.resultados", { n: resultados.length }) : ""}
          </p>
        </div>
      ) : null}
    </div>
  );
}
