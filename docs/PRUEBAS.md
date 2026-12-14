# Pruebas

| Capa | Comando | Qué cubre | Necesita |
|---|---|---|---|
| Datos | `npm run datos:verificar` | Referencias, polígonos, conectividad del grafo en `data/original` | nada |
| Unitarias | `npm test` | CSV, geometría, BSP, búsqueda (resultados de referencia del original), importación, validación, seed, paleta | nada |
| Base de datos | `npm run test:db` | RLS por rol (anon, sin rol, solo lectura, editor de contenido, editor de mapas, superadmin), MFA, publicar/restaurar, búsqueda SQL ≡ TypeScript (23 consultas), rutas compartidas y límite de tasa, integridad | Supabase |
| E2E | `npm run test:e2e` | Inicio, tablero de estado, inglés, `/api/salud`, sin desbordamiento horizontal (escritorio y Pixel 7) | build + navegador |

## Pruebas de base de datos
Variables (con Supabase local: `npx supabase status -o env`):

| Variable | Valor |
|---|---|
| `SUPABASE_URL` | `API_URL` |
| `SUPABASE_ANON_KEY` | `ANON_KEY` (o `PUBLISHABLE_KEY`) |
| `SUPABASE_SERVICE_ROLE_KEY` | `SERVICE_ROLE_KEY` (o `SECRET_KEY`) |
| `SUPABASE_JWT_SECRET` | `JWT_SECRET` (las pruebas firman JWT HS256 de usuarios de prueba) |
| `SUPABASE_DB_URL` | `DB_URL` (se insertan usuarios en `auth.users` y se inspecciona el esquema) |

```bash
npm run db:start && npm run db:seed && npm run test:db
```
Las pruebas son **idempotentes**: parten de `sembrar()` y devuelven el borrador a su estado original. Sin Docker:
`tools/emulador-supabase/con-db.sh bash -c "npm run db:seed && npm run test:db"` (ver su README).

## E2E
```bash
npx playwright install chromium
npm run build && npm run test:e2e              # sin base: espera «Sin conexión a Supabase»
E2E_CON_BASE=1 npm run test:e2e                # con base sembrada: espera los conteos reales
```
`E2E_CHROMIUM_PATH` permite usar un Chromium ya instalado.

## Qué se verificó en el Sprint 1
Ver `docs/PLAN.md` §7: 49 unitarias, 72 de base de datos y 10 e2e pasaron en el entorno de generación (PostgreSQL 16 + PostgREST
como emulador de Supabase). La CLI de Supabase y el workflow de GitHub Actions están escritos pero **no se ejecutaron** allí.
