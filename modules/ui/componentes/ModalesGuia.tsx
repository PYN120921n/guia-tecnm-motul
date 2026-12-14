"use client";

import { useLocale, useTranslations } from "next-intl";
import { METROS_POR_UNIDAD } from "@/modules/config";
import { textoDe, useMundo } from "@/modules/escena/mundo";
import { useEscena } from "@/modules/escena/store";
import { btn } from "../estilos";
import { useUi } from "../store";
import { Modal } from "./Modal";

/** Convierte un valor de texto institucional (cadena o lista) en una lista de líneas. */
const lineas = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === "string" && v ? [v] : []);

function Acerca({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const t = useTranslations("Modales");
  const locale = useLocale();
  const textos = useMundo((s) => s.textos);
  const mpu = useMundo((s) => s.metrosPorUnidad);
  const filas = lineas(textoDe(textos, "inst.acerca", locale));
  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo={t("acercaTitulo")}>
      <dl className="grid gap-x-5 gap-y-2 text-[15px] sm:grid-cols-[10rem_1fr]">
        {filas.map((linea, i) => {
          const m = /^([^:]{2,32}):\s*(.+)$/.exec(linea);
          return m ? (
            <div key={i} className="contents">
              <dt className="font-bold text-oro-claro">{m[1]}</dt>
              <dd className="text-papel/95">{m[2]}</dd>
            </div>
          ) : (
            <dd key={i} className="sm:col-span-2 text-papel/95">
              {linea}
            </dd>
          );
        })}
      </dl>
      <p className="mt-5 border-t border-tinta-3 pt-3 text-sm text-gris-claro">{t("acercaPie", { m: mpu || METROS_POR_UNIDAD })}</p>
    </Modal>
  );
}

function Mision({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const t = useTranslations("Modales");
  const locale = useLocale();
  const textos = useMundo((s) => s.textos);
  const bloque = (clave: "mision" | "vision") => ({
    texto: lineas(textoDe(textos, `inst.${clave}`, locale)),
    lema: lineas(textoDe(textos, `inst.${clave}_lema`, locale))[0] ?? "",
    palabras: lineas(textoDe(textos, `inst.${clave}_palabras`, locale)),
  });
  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo={t("misionTitulo")}>
      <div className="grid gap-4 md:grid-cols-2">
        {(["mision", "vision"] as const).map((c) => {
          const b = bloque(c);
          return (
            <section key={c} className="rounded-2xl bg-tinta-2 p-5">
              <h3 className="text-xl font-bold text-oro-vivo">{t(c)}</h3>
              {b.lema ? <p className="mt-1 text-sm font-bold italic text-oro-claro">{b.lema}</p> : null}
              {b.texto.map((p, i) => (
                <p key={i} className="mt-2 text-[15px] leading-relaxed">
                  {p}
                </p>
              ))}
              {b.palabras.length > 0 ? (
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {b.palabras.map((p) => (
                    <li key={p} className="rounded-full bg-oro-vivo/20 px-2.5 py-0.5 text-xs font-bold text-oro-claro">
                      {p}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          );
        })}
      </div>
    </Modal>
  );
}

function Carreras({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const t = useTranslations("Modales");
  const idx = useEscena((s) => s.idx);
  const ver = (codigo: string) => {
    const ui = useUi.getState();
    ui.cerrarModal();
    ui.setPortada(false);
    useEscena.getState().seleccionarCarrera(codigo);
  };
  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo={t("carrerasTitulo")} ancho="w-[min(900px,calc(100vw-24px))]">
      <p className="mb-4 text-sm text-gris-claro">{t("carrerasAyuda")}</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {(idx?.carreras ?? []).map((k) => (
          <li key={k.codigo}>
            <button type="button" onClick={() => ver(k.codigo)} className="flex h-full w-full items-stretch gap-3 rounded-2xl bg-tinta-2 p-3 text-left hover:bg-tinta-3">
              <span className="w-1.5 shrink-0 rounded-full" style={{ backgroundColor: k.color }} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold tracking-wide text-oro-claro">{k.siglas}</span>
                <span className="block font-bold leading-snug">{k.nombre}</span>
                <span className="mt-1 block text-xs text-gris-claro">{t("verEnMapa")} →</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

function Ayuda({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const t = useTranslations("Modales");
  const grupos: Array<[string, string[]]> = [
    ["raton", ["r1", "r2", "r3", "r4"]],
    ["tactil", ["t1", "t2", "t3"]],
    ["teclado", ["k1", "k2", "k3", "k4"]],
  ];
  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo={t("ayudaTitulo")} ancho="w-[min(880px,calc(100vw-24px))]">
      <div className="grid gap-4 md:grid-cols-3">
        {grupos.map(([titulo, claves]) => (
          <section key={titulo} className="rounded-2xl bg-tinta-2 p-4">
            <h3 className="mb-2 font-bold text-oro-vivo">{t(`ayuda.${titulo}`)}</h3>
            <ul className="space-y-1.5 text-[15px] leading-snug">
              {claves.map((k) => (
                <li key={k}>{t(`ayuda.${k}`)}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="mt-5 flex justify-end">
        <button type="button" onClick={onCerrar} className={btn.primario}>
          {t("cerrar")}
        </button>
      </div>
    </Modal>
  );
}

/** Ventanas de información de la guía (se abren desde la portada y la barra superior). */
export function ModalesGuia() {
  const modal = useUi((s) => s.modal);
  const cerrar = () => useUi.getState().cerrarModal();
  return (
    <>
      <Acerca abierto={modal === "acerca"} onCerrar={cerrar} />
      <Mision abierto={modal === "mision"} onCerrar={cerrar} />
      <Carreras abierto={modal === "carreras"} onCerrar={cerrar} />
      <Ayuda abierto={modal === "ayuda"} onCerrar={cerrar} />
    </>
  );
}
