# ADR 0006 · Dependencias fijas y con antigüedad

**Estado:** aceptada (Sprint 1)

## Decisión
Versiones exactas con ≥ 14 días de publicadas; TypeScript 6.0.3; ESLint 9.

## Razones
Mitiga el riesgo de cadena de suministro y respeta los rangos de typescript-eslint (`typescript <6.1`).

## Consecuencias
Dependabot semanal; subir TypeScript/ESLint cuando los plugins lo permitan.
