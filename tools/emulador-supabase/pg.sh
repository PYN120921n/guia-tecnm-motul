#!/bin/bash
# Arranque/parada de un PostgreSQL 16 desechable (datos en /tmp/pgdata-guia, puerto 54322).
PGBIN="${PGBIN:-/usr/lib/postgresql/16/bin}"
PGDATA="${PGDATA:-/tmp/pgdata-guia}"
case "$1" in
  init)
    if [ ! -f "$PGDATA/PG_VERSION" ]; then
      mkdir -p "$PGDATA" && chown postgres:postgres "$PGDATA"
      su postgres -c "$PGBIN/initdb -D $PGDATA -A trust -E UTF8 --locale=C.UTF-8 >/dev/null"
    fi ;;
  start)
    "$0" init
    su postgres -c "$PGBIN/pg_ctl -D $PGDATA -l /tmp/pg-guia.log -o '-p 54322 -c listen_addresses=127.0.0.1 -c unix_socket_directories=/tmp' -w start >/dev/null" ;;
  stop)
    su postgres -c "$PGBIN/pg_ctl -D $PGDATA -m fast stop >/dev/null" 2>/dev/null ;;
  psql)
    shift; "$PGBIN/psql" -h 127.0.0.1 -p 54322 -U postgres -v ON_ERROR_STOP=1 -X -q "$@" ;;
esac
