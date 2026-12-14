#!/bin/bash
# Levanta Postgres + migraciones + PostgREST + proxy /rest/v1, exporta las variables de entorno de Supabase,
# ejecuta el comando indicado desde la raíz del repositorio y lo apaga todo.
#   tools/emulador-supabase/con-db.sh bash -c "npm run db:seed && npm run test:db"
H="$(cd "$(dirname "$0")" && pwd)"
RAIZ="$(cd "$H/../.." && pwd)"
POSTGREST_BIN="${POSTGREST_BIN:-/opt/postgrest/postgrest}"
cleanup() { kill "$PGRST_PID" "$PROXY_PID" 2>/dev/null; wait "$PGRST_PID" "$PROXY_PID" 2>/dev/null; "$H/pg.sh" stop; }
trap cleanup EXIT
"$H/pg.sh" start || exit 1
"$H/aplicar.sh" >/tmp/aplicar-guia.log 2>&1 || { grep -v "NOTICE\|WARNING\|HINT" /tmp/aplicar-guia.log | tail -25; exit 1; }
"$POSTGREST_BIN" "$H/postgrest.conf" >/tmp/pgrst-guia.log 2>&1 & PGRST_PID=$!
node "$H/proxy.mjs" >/tmp/proxy-guia.log 2>&1 & PROXY_PID=$!
for _ in $(seq 1 60); do curl -s -o /dev/null http://127.0.0.1:54321/rest/v1/ && break; sleep 0.5; done
cd "$RAIZ" || exit 1
SECRET="super-secret-jwt-token-with-at-least-32-characters-long"
mint() { node --input-type=module -e "import {SignJWT} from 'jose'; const k=new TextEncoder().encode('$SECRET'); console.log(await new SignJWT({role:'$1'}).setProtectedHeader({alg:'HS256'}).setIssuedAt().setExpirationTime('2h').sign(k));"; }
export SUPABASE_URL=http://127.0.0.1:54321
export NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
export SUPABASE_ANON_KEY="$(mint anon)"
export NEXT_PUBLIC_SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
export SUPABASE_SERVICE_ROLE_KEY="$(mint service_role)"
export SUPABASE_JWT_SECRET=$SECRET
export SUPABASE_DB_URL=postgres://postgres@127.0.0.1:54322/guia
"$@"
