/**
 * Constantes de la maqueta. Equivale a Config.pde del original (Processing 4).
 *
 * Sistema de coordenadas único (decisión ADR-0003):
 *   1 unidad = 1 px del croquis base (1600 × 838) ≈ 0.25 m.
 *   x = este, y = sur, z = arriba.
 *   En Three.js (y arriba) se usa (x, z, y): ver modules/escena/coordenadas.ts (Fase 1).
 */

export const MAPA_W = 1600;
export const MAPA_H = 838;
/** Borde de la maqueta alrededor del croquis. */
export const BASE_MARGEN = 34;
/** Grosor de la "mesa" de la maqueta. */
export const BASE_GROSOR = 26;
/** Alto de cada piso (unidades). */
export const PISO_ALTO = 22;
/** Escala APROXIMADA: el croquis no trae escala. */
export const METROS_POR_UNIDAD = 0.25;
/** Velocidad de Poncho al guiar (unidades/segundo). */
export const VEL_PASEO = 140;
/** Campo de visión de la cámara (grados). */
export const FOV_GRADOS = 42;
/** Separación entre plantas en la vista interior. */
export const EXPLOSION_PISOS = 30;

/** Referencia del nodo de la entrada principal en grafo_nodos.csv (tipo "entrada"). */
export const ENTRADA_REF = "ENTRADA";

// ── Cámara (Camara.pde) ─────────────────────────────────────────────────────
export const CAMARA_PITCH_MIN_GRADOS = 9;
export const CAMARA_PITCH_MAX_GRADOS = 88;
export const CAMARA_DIST_MIN = 90;
export const CAMARA_DIST_MAX = 5200;

// ── Rutas (Ruta.pde / UI.pde) ───────────────────────────────────────────────
/** Iteraciones del suavizado de Chaikin. */
export const RUTA_CHAIKIN_ITERACIONES = 2;
/** Paso del remuestreo de la polilínea (unidades). */
export const RUTA_REMUESTREO_PASO = 4;
/** Tolerancia de Douglas-Peucker para las indicaciones en texto (unidades). */
export const RUTA_DP_TOLERANCIA = 15;
/** Velocidad de caminata para estimar el tiempo (metros por minuto). */
export const METROS_POR_MINUTO = 75;

// ── Datos ───────────────────────────────────────────────────────────────────
/** Un edificio con alto <= este valor es una zona plana (cancha, estacionamiento). */
export const ALTO_ZONA_MAX = 0.1;
/** Grosor de muro exterior al repartir aulas (BSP). */
export const BSP_MARGEN = 2.2;
/** Mitad del grosor de los tabiques entre aulas (BSP). */
export const BSP_TABIQUE = 1.1;
