# Guía interactiva 3D del ITS Motul

Réplica mejorada de la guía hecha en Processing 4: **kioscos táctiles** del TecNM Campus Motul y **web pública** para celular.
Next.js 16 · React 19 · Tailwind 4 · Supabase (Postgres, Auth, Storage, Realtime, RLS) · TypeScript en todo.

> Estado: **Sprint 1 de 7 (Fase 0 · Cimientos)**. Hay base de datos con seguridad, datos sembrados desde la versión original,
> buscador, validaciones, CI y una página de estado. La maqueta 3D llega en el Sprint 2. Ver `docs/PLAN.md`.

## Requisitos
* Node.js ≥ 22.12 (`.nvmrc`) y npm.
* Docker (para Supabase local). La CLI de Supabase viene como dependencia de desarrollo (`npx supabase`).

## Inicio rápido
```bash
npm ci
cp .env.example .env.local        # rellena las claves con lo que imprime el paso siguiente
npm run db:start                  # Supabase local; aplica supabase/migrations
npx supabase status -o env        # URL y claves → .env.local (NEXT_PUBLIC_SUPABASE_URL, _ANON_KEY, SUPABASE_SERVICE_ROLE_KEY)
npm run db:seed                   # siembra y publica el campus desde data/original/*.csv
npm run dev                       # http://localhost:3000  (tablero de estado)
```
Sin Supabase también arranca: la página muestra cómo conectarlo. `NEXT_PUBLIC_*` se incrustan al compilar: haz un build por entorno.

## Scripts
| Comando | Qué hace |
|---|---|
| `npm run check` | Datos + lint + tipos + pruebas unitarias (lo que corre el CI primero). |
| `npm run datos:verificar` | Valida los CSV originales (referencias, polígonos, grafo) sin base de datos. |
| `npm test` | Pruebas unitarias (Vitest). |
| `npm run test:db` | Pruebas de integración contra Supabase: RLS, versiones, búsqueda SQL≡TS, rutas. Ver `docs/PRUEBAS.md`. |
| `npm run test:e2e` | Pruebas de humo con Playwright (escritorio y celular). |
| `npm run db:start / db:stop / db:reset` | Supabase local. |
| `npm run db:seed` | Sembrado idempotente (`--dry-run`, `--solo-borrador`, `--reemplazar`). |
| `npm run db:types` | Regenera `src/lib/supabase/database.types.ts`. |
| `npm run docs:diccionario` | Regenera `docs/DICCIONARIO_DATOS.md` desde la base de datos. |

## Estructura
```
supabase/migrations/   esquema, RLS, funciones, Storage y Realtime (única fuente de SQL del producto)
src/modules/           lógica por pestaña de Processing + módulos nuevos (cada uno con README)
src/lib/               entorno (Zod), clientes de Supabase, resumen del mapa
src/app, src/i18n      Next.js (App Router), next-intl (es/en), proxy de idioma
data/original/         CSV y texto del original (fuente del seed; `ejemplo = 1` marca datos de muestra)
scripts/               seed, verificación de datos, generador del diccionario (TypeScript)
tests/db, tests/e2e    integración con Supabase y Playwright
tools/emulador-supabase  arnés sin Docker (solo para pruebas)
docs/                  PLAN, SUPUESTOS, ESPECIFICACION, ADR, DICCIONARIO_DATOS, PRUEBAS, PROMPT_CONTINUACION
```

## Datos y versiones
* El contenido del mapa es **versionado**: se edita el *borrador* y `publicar_mapa()` crea una versión nueva e inmutable
  (historial y reversión con `restaurar_version()`). El público lee solo lo publicado.
* Los datos de muestra están marcados `ejemplo = true`; el tablero de la portada muestra cuántos faltan por sustituir.
* Toda tabla nueva necesita `GRANT` explícitos y RLS (las migraciones revocan los permisos por defecto de anon/authenticated).

## Despliegue (Vercel + Supabase)
1. Proyecto Supabase por entorno (dev/staging/prod): `npx supabase link` y `npx supabase db push`.
2. Variables en Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (solo servidor), `RATE_LIMIT_SALT`, `NEXT_PUBLIC_CAMPUS_SLUG`.
3. Sembrar una sola vez: `npm run db:seed` con las claves del proyecto remoto en `.env.local`.
4. Para los administradores, activar MFA en Supabase Auth (el RLS exige `aal2`).

Licencia: uso interno del TecNM Campus Motul (sin licencia pública).
