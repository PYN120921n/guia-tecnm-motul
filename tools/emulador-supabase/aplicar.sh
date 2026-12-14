#!/bin/bash
# Recrea la base "guia": stubs de Supabase + todas las migraciones de supabase/migrations.
H="$(cd "$(dirname "$0")" && pwd)"
RAIZ="$(cd "$H/../.." && pwd)"
"$H/pg.sh" psql -d postgres -c "drop database if exists guia" -c "create database guia" >/dev/null
"$H/pg.sh" psql -d guia -f "$H/stub-supabase.sql" >/dev/null || exit 1
for f in "$RAIZ"/supabase/migrations/*.sql; do
  echo "→ $(basename "$f")"
  "$H/pg.sh" psql -d guia -f "$f" || { echo "FALLÓ $f"; exit 1; }
done
echo "migraciones OK"
