# =====================================================================
# Logicalis PM — Internal Web (Next.js 15)
# Multi-stage build: deps -> builder (next build) -> runner
# Requires `output: 'standalone'` in next.config.mjs
# =====================================================================

# ---------- 1. deps: install dependencies ------------
FROM node:20-alpine AS deps
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@11.1.2 --activate

WORKDIR /repo

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml .npmrc ./
COPY apps/web/package.json apps/web/package.json
COPY packages/ui/package.json packages/ui/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json

RUN pnpm install --frozen-lockfile --filter @logicalis/web...

# ---------- 2. builder: build packages + next build -----------------
FROM node:20-alpine AS builder
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV NEXT_TELEMETRY_DISABLED=1
RUN corepack enable && corepack prepare pnpm@11.1.2 --activate

WORKDIR /repo

COPY --from=deps /repo/ ./
COPY tsconfig.base.json ./
COPY packages/ packages/
COPY apps/web/ apps/web/

RUN pnpm install --frozen-lockfile --filter @logicalis/web... --filter @logicalis/ui... --filter @logicalis/shared-types...
RUN pnpm --filter @logicalis/shared-types run build || true
RUN pnpm --filter @logicalis/ui run build || true
RUN pnpm --filter @logicalis/web run build

# ---------- 3. runner: standalone server, non-root --------------------
FROM node:20-alpine AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PNPM_HOME="/pnpm" \
    PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@11.1.2 --activate \
    && apk add --no-cache wget \
    && addgroup -g 1001 -S nodejs \
    && adduser -S nextjs -u 1001 -G nodejs

WORKDIR /app

# next build with output: 'standalone' emits a minimal server.js
# under .next/standalone/apps/web, alongside public/ and .next/static/.
COPY --from=builder --chown=nextjs:nodejs /repo/apps/web/public ./public
COPY --from=builder --chown=nextjs:nodejs /repo/apps/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /repo/apps/web/.next/static ./apps/web/.next/static

USER nextjs
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
EXPOSE 3000

CMD ["node", "apps/web/server.js"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1
