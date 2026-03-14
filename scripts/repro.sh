#!/usr/bin/env bash
set -euo pipefail
MODE="${1:-bad}"
if [[ "$MODE" != "bad" && "$MODE" != "good" ]]; then
  echo "usage: $0 [bad|good]" >&2
  exit 1
fi
cp "schema.${MODE}.sql" schema.sql

docker compose down -v --remove-orphans >/dev/null 2>&1 || true
docker compose up --build -d
for _ in $(seq 1 60); do
  if curl -sSf http://127.0.0.1:5678/graphql -H 'content-type: application/json' --data '{"query":"{ __typename }"}' >/dev/null 2>&1; then
    break
  fi
  sleep 1
done
yarn check
