# Logicalis PM — Operations Quick Reference

The 20 most common commands for someone running the Logicalis PM platform.
For longer-form instructions, see [RUNBOOK.md](./RUNBOOK.md).

All paths are relative to the repo root unless noted otherwise.

---

## Bring the stack up / down

```bash
# Infrastructure only (DBs, queues, storage)
docker compose -f infra/docker-compose.yml up -d                              # dev
docker compose -f infra/docker-compose.prod.yml --profile infra up -d         # prod

# Full stack (prod — infra + apps + caddy)
docker compose -f infra/docker-compose.prod.yml --profile apps up -d

# Tear down (keep volumes)
docker compose -f infra/docker-compose.prod.yml --profile apps down

# Tear down AND wipe data
docker compose -f infra/docker-compose.prod.yml --profile apps down -v
```

## Logs

```bash
# Tail api logs
docker compose -f infra/docker-compose.prod.yml logs -f --tail=200 api

# Tail only error lines
docker compose -f infra/docker-compose.prod.yml logs -f api \
  | jq 'select(.level>=40)'

# Specific container
docker logs -f logicalis-api --tail=200
```

## Health checks

```bash
# Inside the container network
docker compose -f infra/docker-compose.prod.yml exec api \
  wget -qO- http://localhost:4000/api/health/live

# From the host (after Caddy is up)
curl -fs https://$CADDY_DOMAIN/api/health
curl -fs https://$CADDY_DOMAIN/api/health/ready
curl -fs https://$CADDY_DOMAIN/api/metrics | head
```

## Database

```bash
# Connect
docker compose -f infra/docker-compose.prod.yml exec postgres \
  psql -U "$POSTGRES_USER" logicalis_pm

# Apply a migration
docker compose -f infra/docker-compose.prod.yml exec api \
  npx prisma migrate deploy --schema=./prisma/schema.prisma

# Backup
docker exec logicalis-postgres pg_dump -U logicalis logicalis_pm \
  > /var/backups/logicalis-pm/$(date -u +%Y%m%d).sql

# Restore
docker exec -i logicalis-postgres psql -U logicalis logicalis_pm \
  < /var/backups/logicalis-pm/20260101.sql
```

## Redis

```bash
# Open redis-cli (uses REDIS_PASSWORD from env)
docker compose -f infra/docker-compose.prod.yml exec redis \
  sh -c "redis-cli -a \"$REDIS_PASSWORD\" ping"

# List BullMQ queues
docker compose -f infra/docker-compose.prod.yml exec redis \
  sh -c "redis-cli -a \"$REDIS_PASSWORD\" KEYS 'bull:*' | sort -u | head"

# Failed jobs count
docker compose -f infra/docker-compose.prod.yml exec redis \
  sh -c "redis-cli -a \"$REDIS_PASSWORD\" ZCARD 'bull:notifications:failed'"
```

## MinIO (object storage)

```bash
# Alias (one time per shell)
docker run --rm -it minio/mc:latest \
  alias set local http://host.docker.internal:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD"

# List bucket
docker run --rm minio/mc:latest ls local/logicalis-pm

# Mirror to local backup
docker run --rm -v /var/backups/minio:/backup minio/mc:latest \
  mirror local/logicalis-pm /backup/logicalis-pm
```

## Rolling restart (zero downtime)

```bash
docker compose -f infra/docker-compose.prod.yml --profile apps up -d --no-deps --build api
docker compose -f infra/docker-compose.prod.yml --profile apps up -d --no-deps --build web
docker compose -f infra/docker-compose.prod.yml --profile apps up -d --no-deps --build portal
```

## Inspect / debug

```bash
# Resource usage
docker stats --no-stream

# Top inside a container
docker compose -f infra/docker-compose.prod.yml exec api top -bn1 | head

# File descriptor / connection issues
docker compose -f infra/docker-compose.prod.yml exec api \
  sh -c "cat /proc/1/status | grep -E '^(VmRSS|FDSize|Threads):'"

# Tail pino logs at warn+
docker compose -f infra/docker-compose.prod.yml logs api --no-log-prefix \
  | grep -E '"level":(40|50|60)'
```

## Cache / build

```bash
# Bust Docker build cache for one image
docker builder prune -f --filter "label=org.opencontainers.image.title=pm-api"

# Update base images
docker compose -f infra/docker-compose.prod.yml pull
```

## Tests

```bash
# Unit + integration
pnpm test

# E2E (Playwright smoke)
pnpm --filter @logicalis/e2e test:smoke

# Full Playwright run
pnpm --filter @logicalis/e2e test

# Single Playwright spec
pnpm --filter @logicalis/e2e exec playwright test specs/01-sales-opportunity.spec.ts
```

## Misc.

```bash
# Open Prisma Studio (dev only)
pnpm --filter @logicalis/db studio

# Open Caddy admin API
docker compose -f infra/docker-compose.prod.yml exec caddy \
  caddy adapt --config /etc/caddy/Caddyfile --pretty

# Time sync check (TLS issues if host clock skews)
timedatectl status
```
