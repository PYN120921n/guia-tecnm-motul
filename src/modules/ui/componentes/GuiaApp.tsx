"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { webglDisponible } from "@/lib/webgl";
import { cargarMapa, type RespuestaMapa } from "@/lib/mapa/cliente";
import { construirIndices, type Indices } from "@/modules/datos";
import { derivarMundo, useMundo } from "@/modules/escena/mundo";
import { useEscena } from "@/modules/escena/store";
import { useAtajos } from "../atajos";
import { useUi } from "../store";
import { AvisoRecorrido } from "./AvisoRecorrido";
import { BarraLateral } from "./BarraLateral";
import { BarraSuperior } from "./BarraSuperior";
import { Cargando, ErrorMapa } from "./Cargando";
import { Minimapa } from "./Minimapa";
import { ModalesGuia } from "./ModalesGuia";
import { PanelInfo } from "./PanelInfo";
import { PistaInferior, PistaTactil } from "./PistaInferior";
import { PlanoCroquis } from "./PlanoCroquis";
import { Portada } from "./Portada";
import { TarjetaRuta } from "./TarjetaRuta";
import { TooltipHover } from "./Tooltip";

const EscenaCanvas = dynamic(() => import("@/modules/escena/componentes/EscenaCanvas"), { ssr: false });

function GuiaListo({ idx, datos }: { idx: Indices; datos: RespuestaMapa }) {
  const t = useTranslations();
  const portada = useUi((s) => s.portada);
  const plano = useUi((s) => s.plano);
  const minimapa = useUi((s) => s.minimapa);
  const nombreCorto = useMundo((s) => s.nombreCorto);
  const institucion = useMundo((s) => s.institucion);
  const webgl = useMemo(() => webglDisponible(), []);
  const reducirMovimiento = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const hayEjemplos = useMemo(() => {
    const m = datos.mapa;
    return [m.edificios, m.espacios, m.carreras, m.personal, m.extraescolares].some((lista) => lista.some((x) => x.ejemplo));
  }, [datos.mapa]);
  useAtajos();

  return (
    <main className="superficie-guia fixed inset-0 overflow-hidden bg-tinta text-papel">
      {webgl ? (
        <EscenaCanvas
          idx={idx}
          textoArco={t("Guia.arco", { campus: nombreCorto.toUpperCase() })}
          textoEntrada={t("Guia.entrada")}
          giroAutomatico={portada && !reducirMovimiento}
        />
      ) : (
        <div className="cielo-oscuro absolute inset-0" />
      )}
      <BarraSuperior campus={nombreCorto} />
      <BarraLateral />
      {minimapa ? <Minimapa /> : null}
      <PistaInferior />
      <PistaTactil />
      <PanelInfo />
      <TarjetaRuta />
      <AvisoRecorrido />
      {plano || !webgl ? <PlanoCroquis /> : null}
      {!webgl ? (
        <p role="alert" className="absolute inset-x-0 top-[72px] z-30 mx-auto w-fit max-w-[92vw] rounded-lg bg-oro-vivo px-4 py-2 text-center text-sm font-bold text-tinta shadow-lg">
          {t("Guia.sinWebgl")}
        </p>
      ) : null}
      <TooltipHover />
      <Portada campus={nombreCorto} institucion={institucion} hayEjemplos={hayEjemplos} />
      <ModalesGuia />
    </main>
  );
}

function GuiaContenido() {
  const consulta = useQuery({ queryKey: ["mapa"], queryFn: cargarMapa });
  const datos = consulta.data;
  const idx = useMemo(
    () => (datos ? construirIndices(datos.mapa, { ancho: datos.mapa.campus.mapa_ancho, alto: datos.mapa.campus.mapa_alto }) : null),
    [datos],
  );

  useEffect(() => {
    document.body.classList.add("guia");
    return () => document.body.classList.remove("guia");
  }, []);

  useEffect(() => {
    if (!datos || !idx) return;
    useMundo.getState().cargar(derivarMundo(datos.mapa, datos.ajustes, datos.fuente));
    useEscena.getState().cargar(idx);
    useUi.getState().fijarIncluirProfesores(datos.ajustes["busqueda.incluir_profesores"] === true);
  }, [datos, idx]);

  const sincronizado = useEscena((s) => idx !== null && s.idx === idx);

  if (consulta.isError) return <ErrorMapa onReintentar={() => void consulta.refetch()} />;
  if (!datos || !idx || !sincronizado) return <Cargando />;
  return <GuiaListo idx={idx} datos={datos} />;
}

/** Guía 3D interactiva: carga el mapa publicado y arma la maqueta, el HUD, el panel y la portada. */
export function GuiaApp() {
  const [cliente] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 5 * 60_000, refetchOnWindowFocus: false, retry: 1 } } }));
  return (
    <QueryClientProvider client={cliente}>
      <GuiaContenido />
    </QueryClientProvider>
  );
}
