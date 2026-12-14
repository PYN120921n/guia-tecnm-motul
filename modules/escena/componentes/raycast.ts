import { Mesh } from "three";

/** El raycast normal de una malla, para restaurarlo al cerrar un interior. */
export const raycastNormal = Mesh.prototype.raycast;

/** Las mallas con este raycast no reciben eventos del puntero (techos abiertos, tabiques, líneas). */
export const sinRaycast = (): void => undefined;
