"use client";

import { useEffect } from "react";
import { camaraApi } from "@/modules/camara/api";
import { useEscena } from "@/modules/escena/store";
import { useRuta } from "@/modules/ruta/store";
import { useAcciones } from "./acciones";
import { enfocarBusqueda } from "./foco";
import { useUi } from "./store";

const esCampo = (el: HTMLElement | null): boolean => !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

/** Atajos de teclado de la guía (la cámara tiene los suyos: W A S D, Q E, flechas y + −). */
export function useAtajos(): void {
  const { inicio } = useAcciones();

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const objetivo = e.target as HTMLElement | null;
      if (esCampo(objetivo)) return;
      const ui = useUi.getState();
      if (ui.portada || ui.modal) return; // los diálogos nativos manejan su propio teclado

      switch (e.key) {
        case "/":
        case "b":
        case "B":
          e.preventDefault();
          enfocarBusqueda();
          break;
        case "h":
        case "H":
        case "?":
          ui.abrirModal("ayuda");
          break;
        case "l":
        case "L":
          ui.alternarEtiquetas();
          break;
        case "c":
        case "C":
          ui.alternarPlano();
          break;
        case "m":
        case "M":
          ui.alternarMinimapa();
          break;
        case "1":
          camaraApi.actual?.vista("general");
          break;
        case "2":
          camaraApi.actual?.vista("aerea");
          break;
        case "3":
          camaraApi.actual?.vista("perfil");
          break;
        case "i":
        case "I": {
          const s = useEscena.getState().seleccion;
          if (s.edificio) useEscena.getState().alternarInterior(s.edificio);
          break;
        }
        case "[":
        case "]": {
          const e2 = useEscena.getState();
          const abierto = e2.seleccion.abierto ? e2.idx?.edificioPorCodigo.get(e2.seleccion.abierto) : null;
          if (abierto) e2.fijarPiso(Math.max(0, Math.min(abierto.pisos, e2.seleccion.pisoVista + (e.key === "]" ? 1 : -1))));
          break;
        }
        case " ":
          if ((objetivo === document.body || objetivo?.tagName === "CANVAS") && useRuta.getState().plan) {
            e.preventDefault();
            useRuta.getState().alternarPausa();
          }
          break;
        case "Escape":
          if (ui.plano) ui.setPlano(false);
          else if (useRuta.getState().plan) inicio();
          else useEscena.getState().limpiar();
          break;
      }
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [inicio]);
}
