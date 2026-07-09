#!/usr/bin/env bash
# Bring up the local development infrastructure.
set -euo pipefail

cd "$(dirname "$0")/.."

# Load .env if present so docker-compose interpolation works.
if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

echo ">>> Starting local infrastructure (Postgres, Redis, MinIO, Mailhog, OnlyOffice, ClamAV)..."
docker compose -f infra/docker-compose.yml up -d

echo ">>> Waiting for services to become healthy..."
docker compose -f infra/docker-compose.yml ps

cat <<EOF

>>> Infrastructure is up. Useful endpoints:
  - Postgres:   localhost:5432  (logicalis / logicalis)
  - Redis:      localhost:6379
  - MinIO API:  http://localhost:9000  (logicalis / logicalis-secret)
  - MinIO UI:   http://localhost:9001
  - Mailhog:    http://localhost:8025
  - OnlyOffice: http://localhost:8080
  - ClamAV:     localhost:3310

>>> Next: pnpm db:migrate && pnpm db:seed
EOF
