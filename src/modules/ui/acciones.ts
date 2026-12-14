"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { camaraApi } from "@/modules/camara/api";
import type { Entidad } from "@/modules/datos";
import { useDialogo } from "@/modules/dialogo/store";
import { useMundo } from "@/modules/escena/mundo";
import { useEscena } from "@/modules/escena/store";
import { planearRuta, resolverDestino, useRuta, type DestinoRuta } from "@/modules/ruta";

const rad = (g: number) => (g * Math.PI) / 180;

/** Acciones que combinan varios stores (ruta + cámara + diálogo) y necesitan textos traducidos. */
export function useAcciones() {
  const t = useTranslations();

  const guiarA = useCallback(
    (destino: DestinoRuta): boolean => {
      const idx = useEscena.getState().idx;
      if (!idx) return false;
      const mundo = useMundo.getState();
      const r = planearRuta(mundo.grafo, idx, destino, mundo.metrosPorUnidad);
      if (!r.ok) {
        useDialogo.getState().decir(t(`Ruta.error.${r.motivo}`));
        return false;
      }
      useEscena.getState().limpiar();
      useRuta.getState().iniciar(r.plan);
      useDialogo.getState().decir(t("Ruta.dialogos.sigueme", { destino: destino.nombre }));
      const o = idx.entrada ?? { x: idx.mapaAncho / 2, y: idx.mapaAlto / 2 };
      camaraApi.actual?.ejecutar({ tipo: "volarPanel", x: o.x, y: o.y, z: 6, dist: 430, yaw: null, pitch: rad(40) }, false);
      return true;
    },
    [t],
  );

  const guiarAEntidad = useCallback(
    (ent: Pick<Entidad, "cat" | "codigo">): boolean => {
      const idx = useEscena.getState().idx;
      if (!idx) return false;
      const destino = resolverDestino(idx, ent);
      if (!destino) {
        useDialogo.getState().decir(t("Ruta.error.sin_destino"));
        return false;
      }
      return guiarA(destino);
    },
    [guiarA, t],
  );

  const detenerRuta = useCallback(() => {
    useRuta.getState().detener();
    useDialogo.getState().callar();
  }, []);

  /** «Inicio»: vuelve a la vista general sin selección, ruta ni recorrido. */
  const inicio = useCallback(() => {
    useEscena.getState().limpiar();
    useRuta.getState().detener();
    useDialogo.getState().callar();
    camaraApi.actual?.vista("general");
  }, []);

  return { guiarA, guiarAEntidad, detenerRuta, inicio };
}
