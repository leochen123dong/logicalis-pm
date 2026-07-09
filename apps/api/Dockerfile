# =====================================================================
# Logicalis PM — NestJS API
# Multi-stage build: deps (production-only) -> builder (compile) -> runner
# =====================================================================

# ---------- 1. deps: install production dependencies only ------------
FROM node:20-alpine AS deps
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@11.1.2 --activate

WORKDIR /repo

# Copy root manifests + workspace files first to leverage layer cache
# across api/web/portal/package.json changes.
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml .npmrc ./
COPY apps/api/package.json apps/api/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/rbac/package.json packages/rbac/package.json
COPY packages/notifications/package.json packages/notifications/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
COPY packages/doc-templates/package.json packages/doc-templates/package.json

RUN pnpm install --frozen-lockfile --filter @logicalis/api...

# ---------- 2. builder: build packages + api with full devDeps -------
FROM node:20-alpine AS builder
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@11.1.2 --activate

WORKDIR /repo

COPY --from=deps /repo/ ./
COPY tsconfig.base.json ./
COPY packages/ packages/
COPY apps/api/ apps/api/
COPY scripts/ scripts/ 2>/dev/null || true

# Build workspace dependencies first so @logicalis/db etc. emit dist/.
RUN pnpm install --frozen-lockfile --filter @logicalis/api... --filter @logicalis/db
RUN pnpm --filter @logicalis/db run build
RUN pnpm --filter @logicalis/api run prisma:generate
RUN pnpm --filter @logicalis/api run build

# Prune dev deps so we ship only what's needed to run.
RUN pnpm --filter @logicalis/api deploy /app --prod --no-lockfile

# ---------- 3. runner: minimal Alpine image with non-root user --------
FROM node:20-alpine AS runner
ENV NODE_ENV=production \
    PNPM_HOME="/pnpm" \
    PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@11.1.2 --activate \
    && apk add --no-cache wget \
    && addgroup -g 1001 -S nodejs \
    && adduser -S nestjs -u 1001 -G nodejs

WORKDIR /app

# `pnpm deploy` copied a self-contained node_modules + package.json
COPY --from=builder --chown=nestjs:nodejs /app/ ./
# Bring in built TS sources (nest build emits ESM .js under dist/)
COPY --from=builder --chown=nestjs:nodejs /repo/apps/api/dist ./dist
# Prisma generated client + schema/migrations
COPY --from=builder --chown=nestjs:nodejs /repo/packages/db/prisma ./prisma

ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

USER nestjs

# Run migrations on startup is a deliberate no-op here. Prisma migrate
# deploy is handled in CI deploy job / release pipeline, not at boot.
CMD ["node", "dist/main.js"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://localhost:4000/api/health/live || exit 1
