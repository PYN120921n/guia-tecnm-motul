# ADR 0005 · Búsqueda dual (SQL y TypeScript) con equivalencia probada

**Estado:** aceptada (Sprint 1)

## Decisión
`buscar_entidades()` en Postgres (pg_trgm + unaccent) y `buscar()` en TypeScript usan la misma puntuación del original.

## Razones
El cliente necesita buscar sin conexión (kiosco offline); el servidor ofrece búsqueda a otros consumidores. Una prueba compara 23 consultas (orden y puntajes).

## Consecuencias
Cualquier cambio de reglas se hace en ambos lados y la prueba lo detecta.
