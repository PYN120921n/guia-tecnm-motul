/**
 * Apertura (0 = cerrado, 1 = interior abierto) de cada edificio, actualizada en cada cuadro por su malla.
 * El interior la lee para sincronizar alturas y posiciones sin pasar por React.
 */
export const aperturas = new Map<string, number>();
