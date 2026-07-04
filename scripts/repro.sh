#!/usr/bin/env bash
set -euo pipefail
MODE="${1:-bad}"
DB_NAME="${DB_NAME:-ouchmyfinger_repro}"
PGHOST="${PGHOST:-127.0.0.1}"
PGPORT="${PGPORT:-5432}"
PGUSER="${PGUSER:-postgres}"
PORT="${PORT:-5678}"
DATABASE_URL="${DATABASE_URL:-postgres://${PGUSER}@${PGHOST}:${PGPORT}/${DB_NAME}}"

if [[ "$MODE" != "bad" && "$MODE" != "good" ]]; then
  echo "usage: $0 [bad|good]" >&2
  exit 1
fi

psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d postgres -v ON_ERROR_STOP=1 <<SQL
DROP DATABASE IF EXISTS ${DB_NAME};
CREATE DATABASE ${DB_NAME};
SQL
psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$DB_NAME" -v ON_ERROR_STOP=1 -f "schema.${MODE}.sql"

PORT="$PORT" DATABASE_URL="$DATABASE_URL" REPRO_MODE="$MODE" corepack yarn server >/tmp/ouchmyfinger-${MODE}.log 2>&1 &
SERVER_PID=$!
cleanup() {
  kill "$SERVER_PID" >/dev/null 2>&1 || true
  wait "$SERVER_PID" >/dev/null 2>&1 || true
}
trap cleanup EXIT

for _ in $(seq 1 30); do
  if ! kill -0 "$SERVER_PID" >/dev/null 2>&1; then
    echo "server exited before becoming ready" >&2
    sed -n '1,160p' "/tmp/ouchmyfinger-${MODE}.log" >&2
    exit 1
  fi
  if curl -sSf "http://127.0.0.1:${PORT}/graphql" \
    -H 'content-type: application/json' \
    --data '{"query":"{ __typename }"}' >/dev/null 2>&1; then
    GRAPHQL_URL="http://127.0.0.1:${PORT}/graphql" corepack yarn check
    exit 0
  fi
  sleep 1
done

echo "server did not become ready" >&2
sed -n '1,160p' "/tmp/ouchmyfinger-${MODE}.log" >&2
exit 1
