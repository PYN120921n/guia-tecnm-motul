# ADR 0001 · Stack: Next.js 16 + Supabase + TypeScript

**Estado:** aceptada (Sprint 1)

## Decisión
Se usa Next.js (App Router, Turbopack), React 19, Tailwind 4, Supabase y TypeScript en todo (SQL solo en migraciones).

## Razones
Es el stack pedido. Next 16 renombra `middleware` a `proxy` (`src/proxy.ts`) y trae Turbopack por defecto, lo que afecta a Serwist (ver riesgos en PLAN.md).

## Consecuencias
Un solo lenguaje reduce fricción: el seed, los scripts y las pruebas de base de datos también son TypeScript.
