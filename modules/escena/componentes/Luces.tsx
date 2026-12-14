"use client";

/**
 * Iluminación del original: ambiente suave + sol cálido (dirección (0.45, −0.35, −0.8) del mapa)
 * + relleno frío. Las intensidades llevan el factor π de la iluminación física de Three.js.
 */
export function Luces() {
  return (
    <>
      <ambientLight color="#6A6C78" intensity={Math.PI * 0.95} />
      {/* dirección del mapa → Three: (x, z, y) = (0.45, −0.8, −0.35); la luz está en el lado opuesto */}
      <directionalLight color="#E4D8C4" intensity={Math.PI * 0.8} position={[-450, 800, 350]} />
      <directionalLight color="#4A5875" intensity={Math.PI * 0.4} position={[500, 250, -600]} />
    </>
  );
}
