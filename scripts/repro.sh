#!/usr/bin/env bash
set -euo pipefail
MODE="${1:-bad}"
DB_NAME="${DB_NAME:-ouchmyfinger_repro}"
DB_ADMIN_URL="${DB_ADMIN_URL:-postgres://postgres@127.0.0.1:5432/postgres}"
DB_URL="${DB_URL:-postgres://postgres@127.0.0.1:5432/${DB_NAME}}"
PORT="${PORT:-5678}"

if [[ "$MODE" != "bad" && "$MODE" != "good" ]]; then
  echo "usage: $0 [bad|good]" >&2
  exit 1
fi

psql "$DB_ADMIN_URL" -v ON_ERROR_STOP=1 <<SQL
DROP DATABASE IF EXISTS ${DB_NAME};
CREATE DATABASE ${DB_NAME};
SQL
psql "$DB_URL" -v ON_ERROR_STOP=1 -f "schema.${MODE}.sql"
PORT="$PORT" DATABASE_URL="$DB_URL" yarn server >/tmp/ouchmyfinger-${MODE}.log 2>&1 &
SERVER_PID=$!
cleanup() {
  kill "$SERVER_PID" >/dev/null 2>&1 || true
  wait "$SERVER_PID" >/dev/null 2>&1 || true
}
trap cleanup EXIT
for _ in $(seq 1 60); do
  if curl -sSf "http://127.0.0.1:${PORT}/graphql" -H 'content-type: application/json' --data '{"query":"{ __typename }"}' >/dev/null 2>&1; then
    break
  fi
  sleep 1
done
GRAPHQL_URL="http://127.0.0.1:${PORT}/graphql" yarn check
