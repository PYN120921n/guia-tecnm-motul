# ADR 0002 · Versionado del mapa por copia de filas

**Estado:** aceptada (Sprint 1)

## Decisión
Cada tabla de contenido lleva (campus_id, version_id) y una clave primaria que empieza por version_id. Publicar clona el borrador (`publicar_mapa`) y restaurar publica una copia de una versión anterior (`restaurar_version`).

## Razones
Alternativa descartada: guardar un JSON por versión. La copia da integridad referencial por versión, búsqueda SQL sobre lo publicado y diferencias consultables; el costo es pequeño (≈ 1 000 filas por versión).

## Consecuencias
El snapshot JSON para clientes se genera con `mapa_publicado()`. Toda tabla nueva con `version_id` debe añadirse a `tablas_versionadas()` (una prueba de integración lo exige).
