import type { ThreeEvent } from "@react-three/fiber";
import { DetectorDobleToque } from "../picking";
import { useEscena } from "../store";

/** Un único detector para toda la escena: el segundo toque cuenta aunque cambie el objeto bajo el puntero. */
const detector = new DetectorDobleToque();

const esClicReal = (e: ThreeEvent<MouseEvent>) => e.delta <= 4;
const esDoble = (e: ThreeEvent<MouseEvent>) => detector.registrar(performance.now(), e.nativeEvent.clientX, e.nativeEvent.clientY);

export function manejadoresEdificio(codigo: string, texto: string) {
  return {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      useEscena.getState().setHover({ tipo: "edificio", codigo, texto });
    },
    onPointerOut: () => {
      const h = useEscena.getState().hover;
      if (h?.tipo === "edificio" && h.codigo === codigo) useEscena.getState().setHover(null);
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      if (!esClicReal(e)) return;
      e.stopPropagation();
      useEscena.getState().clicEdificio(codigo, esDoble(e));
    },
  };
}

export function manejadoresEspacio(codigo: string, texto: string) {
  return {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      useEscena.getState().setHover({ tipo: "espacio", codigo, texto });
    },
    onPointerOut: () => {
      const h = useEscena.getState().hover;
      if (h?.tipo === "espacio" && h.codigo === codigo) useEscena.getState().setHover(null);
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      if (!esClicReal(e)) return;
      e.stopPropagation();
      useEscena.getState().clicEspacio(codigo, esDoble(e));
    },
  };
}

export function clicSuelo(e: ThreeEvent<MouseEvent>): void {
  if (!esClicReal(e)) return;
  detector.registrar(performance.now(), e.nativeEvent.clientX, e.nativeEvent.clientY);
  useEscena.getState().clicVacio();
}
