#!/bin/bash
# Instala PostgreSQL 16 y PostgREST (solo Debian/Ubuntu, como root; pensado para contenedores o CI efímeros).
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq postgresql-16 postgresql-contrib
POSTGREST_VERSION="${POSTGREST_VERSION:-v16.6}"
mkdir -p /opt/postgrest
curl -fsSL -o /opt/postgrest/pgrst.tar.xz \
  "https://github.com/PostgREST/postgrest/releases/download/${POSTGREST_VERSION}/postgrest-${POSTGREST_VERSION}-linux-static-x86-64.tar.xz"
tar -xJf /opt/postgrest/pgrst.tar.xz -C /opt/postgrest
/opt/postgrest/postgrest --version
echo "Listo. Ejecuta: tools/emulador-supabase/con-db.sh npm run db:seed"
