/** ¿Puede este navegador crear un contexto WebGL? (la guía cae al croquis plano si no). */
export function webglDisponible(): boolean {
  try {
    const lienzo = document.createElement("canvas");
    return Boolean(lienzo.getContext("webgl2") ?? lienzo.getContext("webgl"));
  } catch {
    return false;
  }
}
