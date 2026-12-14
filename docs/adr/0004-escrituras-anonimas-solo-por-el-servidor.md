# ADR 0004 · Escrituras anónimas solo por el servidor

**Estado:** aceptada (Sprint 1)

## Decisión
Las tablas de rutas, analítica, comentarios y latidos no tienen políticas para anon/authenticated; los route handlers usan service_role tras validar con Zod y aplicar límite de tasa.

## Razones
La IP solo la ve el servidor; el límite de tasa por hash de IP vive en `limites_tasa` y `consumir_limite()`. Evita spam directo contra PostgREST.

## Consecuencias
Las funciones sensibles se revocan a PUBLIC/anon/authenticated y se conceden solo a service_role.
