/* eslint-disable @next/next/no-img-element -- sprite estático de /public: no necesita el optimizador de imágenes */
import type { Pose } from "@/modules/panel/vista";

/** Sprite 2D de Poncho en una de sus poses (avatar de la barra, panel, carga). */
export function PonchoAvatar({ pose = "saludando", className, alt = "" }: { pose?: Pose; className?: string; alt?: string }) {
  return <img src={`/poncho/poncho.${pose}.png`} alt={alt} className={className} draggable={false} />;
}
