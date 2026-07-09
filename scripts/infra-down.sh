#!/usr/bin/env bash
# Tear down local infrastructure (keeps volumes by default).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ "${1:-}" = "--volumes" ] || [ "${1:-}" = "-v" ]; then
  echo ">>> Stopping services and removing volumes..."
  docker compose -f infra/docker-compose.yml down -v
else
  echo ">>> Stopping services (volumes preserved). Use -v to also remove volumes."
  docker compose -f infra/docker-compose.yml down
fi
