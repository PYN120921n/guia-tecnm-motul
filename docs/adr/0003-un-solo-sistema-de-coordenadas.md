# ADR 0003 · Un solo sistema de coordenadas

**Estado:** aceptada (Sprint 1)

## Decisión
1 unidad = 1 px del croquis base (1600×838) ≈ 0.25 m; x este, y sur, z arriba; Three.js usa (x, z, y).

## Razones
Evita que planos, grafo y escena discrepen (en el original el croquis plano y el de la maqueta no coincidían). Los planos subidos se calibran con una transformación afín de 2–3 puntos.

## Consecuencias
La georreferencia GPS vive en `mapa_versiones.georreferencia` (versionada con el mapa).
