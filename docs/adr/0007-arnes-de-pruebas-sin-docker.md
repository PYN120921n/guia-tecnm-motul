# ADR 0007 · Arnés de pruebas sin Docker

**Estado:** aceptada (Sprint 1)

## Decisión
`tools/emulador-supabase` levanta PostgreSQL + PostgREST con stubs mínimos de Supabase para correr las pruebas de BD donde no hay Docker.

## Razones
Permite verificar migraciones, RLS y el seed con supabase-js real en entornos restringidos. Es la única excepción a «SQL solo en migraciones».

## Consecuencias
La fuente de verdad sigue siendo `supabase start`; el CI usa la CLI real.
