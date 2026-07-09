# Logicalis PM — Operational Runbook

> Audience: on-call engineers, SRE, and DBAs responsible for keeping the
> Logicalis 项目管理平台 (Logicalis PM) running in production.
>
> Source of truth: this document lives at `docs/ops/RUNBOOK.md` in the repo.
> Update it whenever runbooks change; never put operational knowledge only in
> Slack threads or personal notes.

---

## 1. Deployment

The platform ships as a single docker-compose stack with two profiles:

| Profile   | What it starts up                                         |
|-----------|-----------------------------------------------------------|
| `infra`   | Postgres, Redis, MinIO, MailHog, OnlyOffice, ClamAV       |
| `apps`    | Everything in `infra` + api, web, portal, caddy           |

### 1.1 First-time / cold deploy

```bash
# 1. Provision the host
apt install -y docker.io docker-compose-plugin   # Debian/Ubuntu
# or: dnf install -y docker docker-compose-plugin # RHEL/Fedora

# 2. Bootstrap config (one time per host)
cp infra/.env.prod.example infra/.env.prod
$EDITOR infra/.env.prod                         # set POSTGRES_PASSWORD,
                                                # REDIS_PASSWORD, ONLYOFFICE_JWT_SECRET,
                                                # CLERK_*, CADDY_DOMAIN, ...

# 3. Bring up the platform
cd /opt/logicalis-pm   # or your checkout dir
docker compose -f infra/docker-compose.prod.yml --profile apps up -d

# 4. Apply DB migrations (idempotent; safe to re-run)
docker compose -f infra/docker-compose.prod.yml exec api \
  npx prisma migrate deploy --schema=./prisma/schema.prisma

# 5. Apply RLS policies (idempotent; tracked in git)
docker compose -f infra/docker-compose.prod.yml exec postgres \
  psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f /docker-entrypoint-initdb.d/rls-policies.sql \
  || echo "RLS already applied or mounted via initdb"

# 6. Smoke test
curl -fs https://${CADDY_DOMAIN}/api/health        # 200 OK
curl -fs https://${CADDY_DOMAIN}/api/health/ready  # status: "ready"
```

### 1.2 Zero-downtime rolling restart

`docker compose up -d --no-deps --build <svc>` rebuilds and recreates one
container at a time. For a single service, the reverse-proxy healthcheck will
keep traffic off the unhealthy container long enough for it to boot.

```bash
# Rolling restart one service at a time — api first, then web/portal
docker compose -f infra/docker-compose.prod.yml --profile apps up -d --no-deps --build api
sleep 5
docker compose -f infra/docker-compose.prod.yml --profile apps up -d --no-deps --build web
sleep 5
docker compose -f infra/docker-compose.prod.yml --profile apps up -d --no-deps --build portal

# Bulk pull-and-restart (e.g. new base image):
docker compose -f infra/docker-compose.prod.yml --profile apps pull
docker compose -f infra/docker-compose.prod.yml --profile apps up -d
```

For multi-replica deployments, run the rolling restart on one node at a time
behind the LB and drain ingress on that node first.

### 1.3 Rollback

```bash
# Pin images to known-good sha (builds publish sha-<sha> tags)
docker compose -f infra/docker-compose.prod.yml --profile apps \
  pull ghcr.io/<owner>/pm-api@sha-<previous-sha>
docker compose -f infra/docker-compose.prod.yml --profile apps up -d api
```

Database schema changes are NOT auto-reverted; coordinate rollbacks with the
schema author and apply a migration revert script out-of-band.

---

## 2. Monitoring

The API ships three canonical endpoints:

| Method | Path                | Purpose                                    |
|--------|---------------------|--------------------------------------------|
| GET    | `/api/health`       | Process liveness — 200 if Node is up       |
| GET    | `/api/health/live`  | Minimal liveness (no dependencies touched) |
| GET    | `/api/health/ready` | Readiness: DB ping; degrades gracefully    |
| GET    | `/api/metrics`      | Prometheus exposition (when wired)         |

### 2.1 Liveness vs. readiness

- **Liveness** (`/api/health/live`) answers "is this container responsive?"
  Restart-on-fail is safe. Used by the Docker `HEALTHCHECK`.
- **Readiness** (`/api/health/ready`) answers "should I receive traffic?"
  Pull from LB on failure; never restart on transient DB blips.

### 2.2 Recommended scrapes / alerts (Prometheus example)

```yaml
# prometheus.yml
scrape_configs:
  - job_name: logicalis-api
    metrics_path: /api/metrics
    scrape_interval: 15s
    static_configs:
      - targets: ['api.internal.logicalis:4000']
  - job_name: logicalis-web
    metrics_path: /api/metrics
    static_configs:
      - targets: ['web.internal.logicalis:3000']
```

```yaml
# Sample Prometheus alerting rules (alertmanager)
groups:
- name: logicalis.rules
  rules:
  - alert: APILatencyP95TooHigh
    expr: histogram_quantile(0.95, sum by (le, route) (rate(http_request_duration_seconds_bucket{route=~"/api/.+",service="logicalis-api"}[5m]))) > 0.5
    for: 10m
    labels: { severity: warning, team: platform }
    annotations:
      summary: "API p95 latency > 500ms on {{ $labels.route }}"

  - alert: APIErrorRateTooHigh
    expr: sum(rate(http_requests_total{service="logicalis-api",status=~"5.."}[5m])) / sum(rate(http_requests_total{service="logicalis-api"}[5m])) > 0.01
    for: 5m
    labels: { severity: page, team: platform }
    annotations:
      summary: "API 5xx rate > 1% over 5m"

  - alert: ReadinessProbeFailing
    expr: probe_success{job="logicalis-api-ready"} == 0
    for: 2m
    labels: { severity: page, team: platform }
    annotations:
      summary: "/api/health/ready failing on logicalis-api"

  - alert: PostgresTooManyConnections
    expr: pg_stat_activity_count > 0.8 * pg_settings_max_connections
    for: 5m
    labels: { severity: warning, team: platform }
```

### 2.3 Logs

Structured JSON logs (pino) to STDOUT. Tail in real time:

```bash
docker compose -f infra/docker-compose.prod.yml logs -f --tail=200 api
docker compose -f infra/docker-compose.prod.yml logs -f --tail=200 web
```

In production, ship logs to your central aggregator (Loki / CloudWatch /
Elastic) using a Fluent Bit sidecar or driver-specific plugin.

---

## 3. Backup & restore

### 3.1 Postgres

```bash
# Dump (logical, compresses well with -Fc)
docker exec logicalis-postgres \
  pg_dump -U "$POSTGRES_USER" -Fc logicalis_pm \
  > /var/backups/logicalis-pm/$(date -u +%Y%m%dT%H%M%SZ).dump

# Plain SQL (for human inspection / smaller dbs)
docker exec logicalis-postgres \
  pg_dump -U "$POSTGRES_USER" logicalis_pm \
  > /var/backups/logicalis-pm/$(date -u +%Y%m%dT%H%M%SZ).sql

# Restore (binary)
docker exec -i logicalis-postgres \
  pg_restore -U "$POSTGRES_USER" -d logicalis_pm --clean --if-exists \
  < /var/backups/logicalis-pm/<dump-file>.dump

# Restore (plain SQL)
docker exec -i logicalis-postgres \
  psql -U "$POSTGRES_USER" -d logicalis_pm -v ON_ERROR_STOP=1 \
  < /var/backups/logicalis-pm/<dump-file>.sql
```

Recommended cadence: **daily full backup, 30-day retention; weekly archive
with 1-year retention in cold storage (S3 / OSS).** Verify restores monthly
against a sandbox container.

### 3.2 MinIO (object storage)

```bash
# Mirror bucket to local directory using the MinIO client in a one-shot container
docker run --rm -v /var/backups/logicalis-pm/minio:/backup \
  minio/mc:latest \
  sh -c '
    mc alias set local http://host.docker.internal:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" &&
    mc mirror --overwrite --remove local/logicalis-pm /backup/logicalis-pm
  '

# Restore
docker run --rm -v /var/backups/logicalis-pm/minio:/backup \
  minio/mc:latest \
  sh -c '
    mc alias set local http://host.docker.internal:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" &&
    mc mirror --overwrite /backup/logicalis-pm local/logicalis-pm
  '
```

For object storage in real production, prefer the vendor-native snapshot tools
(MinIO server-side bucket replication, Wasabi/S3 lifecycle policies).

### 3.3 Document templates

The contents under `packages/doc-templates/templates/` are **source code**.
Version-control them in git like any other asset; treat a "lost template" as
a code loss, not an ops loss. Re-deploy via normal `pnpm build` / container
build flow.

### 3.4 Backup verification script

Every Monday morning, the on-call should:

1. Restore the previous night's dump into `logicalis-postgres-restore` (a
   stand-alone container with `--read-only`).
2. Run `pnpm --filter @logicalis/db run seed` on a freshly-migrated copy.
3. Confirm restored artifact count ≥ previous production count.

Record the verification result in the platform channel.

---

## 4. Disaster recovery

### 4.1 Database is corrupted or wiped

1. Pause writes: stop the api/web/portal containers.
   ```bash
   docker compose -f infra/docker-compose.prod.yml --profile apps stop api web portal caddy
   ```
2. Restore from latest dump (see §3.1).
3. Replay any WAL / logical decoding replication slot if enabled.
4. Run migrations to replay anything pending:
   ```bash
   docker compose -f infra/docker-compose.prod.yml --profile apps run --rm api \
     npx prisma migrate deploy --schema=./prisma/schema.prisma
   ```
5. Re-apply RLS policies (idempotent SQL file in repo).
6. Bring the stack back up; verify `/api/health/ready`.

### 4.2 MinIO bucket deleted

1. Stop the api (so writes don't pile against a missing bucket).
2. Restore from backup (see §3.2), or ask the customer to re-upload if the
   bucket was empty (check audit log via `mc admin trace`).

### 4.3 Region / AZ loss

For single-host deployments: rebuild from `infra/.env.prod` and the most
recent backup at the new provider. For K8s (Phase 3): rely on multi-AZ
deployments + managed Postgres / Redis with cross-region replicas.

### 4.4 Document templates are gone

```bash
git fetch origin main
git checkout origin/main -- packages/doc-templates/templates/
docker compose -f infra/docker-compose.prod.yml --profile apps build api
docker compose -f infra/docker-compose.prod.yml --profile apps up -d --no-deps api
```

Templates live in git; no separate backup is required.

---

## 5. Common incidents

### 5.1 API returns 503

1. `curl -v https://$CADDY_DOMAIN/api/health/live`  — expect 200 even under load.
2. `curl -v https://$CADDY_DOMAIN/api/health/ready` — if 503, scroll into the
   `checks` field. `database: fail: ...` → Postgres problem.
   `redis: fail: ...` → Redis problem.
3. Tail api logs: `docker compose ... logs -f --tail=200 api`.
4. If `database: connect ECONNREFUSED`:
   ```bash
   docker compose -f infra/docker-compose.prod.yml ps postgres
   docker compose -f infra/docker-compose.prod.yml exec postgres pg_isready
   ```
5. If DB is healthy and the issue is inside the app, capture a heap snapshot
   (`docker exec logicalis-api kill -USR2 1`) and scale horizontally.

### 5.2 Webhook 500 errors

Almost always a Clerk signature mismatch:

```bash
docker compose -f infra/docker-compose.prod.yml logs api | grep -i webhook
# Look for: "Invalid Svix signature" or "svix verification failed"
```

Fix:

1. Verify the secret in `infra/.env.prod` matches Clerk Dashboard →
   Webhooks → Endpoint → Signing secret.
2. Ensure body is passed **raw, UTF-8** to the signature verifier (no JSON
   re-serialization). Express + `cookie-parser` does NOT touch the body, so
   the raw stream should be intact — verify with `req.rawBody`.
3. After rotating the secret in Clerk, redeploy the api.

### 5.3 RLS errors ("permission denied for table X")

RLS is enabled on most tables — connections from `logicalis` (owner) BYPASS RLS,
but the application must connect as `logicalis_app` (non-superuser).

```bash
docker compose -f infra/docker-compose.prod.yml exec api env | grep DATABASE_URL
# Must contain logicalis_app, NOT logicalis
```

Fix `infra/.env.prod`'s `DATABASE_URL` (admin connection stays as
`logicalis`, app connection becomes `logicalis_app`). Restart the api.

If you genuinely need to bypass RLS (maintenance only), connect as
`logicalis` and set `SET ROLE logicalis;` or use `DATABASE_URL_ADMIN`.

### 5.4 BullMQ jobs stuck / queue backed up

Symptoms: notifications not sending, document generations queueing without
progress, alerts firing on `bullmq_jobs_failed_total`.

```bash
# Inspect a queue
docker compose -f infra/docker-compose.prod.yml exec redis \
  redis-cli -a "$REDIS_PASSWORD" KEYS 'bull:notifications:*' | head

# Count failed jobs
docker compose -f infra/docker-compose.prod.yml exec redis \
  redis-cli -a "$REDIS_PASSWORD" ZCARD 'bull:notifications:failed'

# Re-queue a job by id
docker compose -f infra/docker-compose.prod.yml exec api \
  node -e "const {Queue}=require('bullmq');const q=new Queue('notifications',{connection:{host:'redis',port:6379,password:process.env.REDIS_PASSWORD}});q.add('process',{jobId:123});"
```

Common root causes:

- Redis OOM → bump `REDIS_MAXMEMORY`, move to dedicated Redis node.
- Max-restart-exceeded → check api logs, the job is poisoned; clear with
  `q.removeJobs('failed', 123)` after triage.
- Downstream HTTP 5xx from Clerk / Feishu / DingTalk — wait for upstream or
  shed load.

### 5.5 OnlyOffice editor fails to load

Symptom: "ONLYOFFICE connection error" in the document UI.

1. `curl -fs ${ONLYOFFICE_URL}/healthcheck` inside the network.
2. Check `JWT_ENABLED` matches between api and OnlyOffice.
3. Verify `ONLYOFFICE_JWT_SECRET` is identical in `infra/.env.prod` on both
   sides. After rotation, restart OnlyOffice first, then api.

### 5.6 ClamAV returning timeouts

1. First start takes 5–10 minutes while ClamAV downloads signature DBs.
2. Bump `start_period` in compose (already 600s) or pre-bake the DBs in the
   image.

---

## 6. Scaling

### 6.1 Horizontal

- **api**: stateless. Scale to N replicas behind Caddy / your LB.
  `api` shares a Redis instance for BullMQ; ensure Redis is sized for the
  multiplied worker count.
- **web / portal**: stateless Next.js servers. Scale behind LB the same way.
- **Next.js static assets**: enable CDN in front of Caddy (Cloudflare, ALB
  with fixed response cache, etc.).
- **Postgres**: vertical first; add PgBouncer in transaction-pool mode before
  scaling > 10 api replicas. Logical replication + read-replica for read
  scaling.

### 6.2 Vertical

| Service     | Cheap-and-fast knobs                                       |
|-------------|------------------------------------------------------------|
| api         | CPU > 1 only matters at p99; memory dominates (heap/RSS)   |
| Postgres    | shared_buffers ≈ 25% RAM; work_mem; max_connections 100–200 |
| Redis       | `maxmemory`, `maxmemory-policy allkeys-lru`, persistence on|
| OnlyOffice  | CPU-heavy; bumps mainly improve editor responsiveness      |
| MinIO       | Disk-bound; NVMe > spinning rust                           |

### 6.3 Phase 3 (≥ 1000 concurrent users)

Move to Kubernetes:

- `api` as a Deployment (≥ 3 replicas, HPA on CPU + custom queue depth).
- `web` / `portal` as Deployments (≥ 2 replicas, HPA on RPS).
- Managed Postgres (Aurora / Cloud SQL) with one writer, one read-replica.
- Managed Redis (ElastiCache / Memorystore) in cluster mode.
- Helm chart at `infra/helm/logicalis-pm/` (Phase 3 deliverable).
- Observability: OpenTelemetry → Tempo / Loki / Mimir (or vendor-managed).

---

## 7. Glossary

- **RLS** — Row-Level Security. Per-tenant filtering enforced by Postgres.
- **RBAC** — Role-Based Access Control. Implemented via Casbin + RLS.
- **BullMQ** — Redis-backed job queue used for notifications, document
  generation, webhooks retry, etc.
- **Caddy** — Go-based reverse-proxy with automatic HTTPS via Let's Encrypt.
- **G1 / G2 / ...** — Project phase milestones documented in `docs/adr/0009`.

For deeper architecture, see `/Users/leo.chen/Desktop/小助理的大别墅/Logicalis项目管理平台/docs/adr/`.
