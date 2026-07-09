// =============================================================================
// Logicalis PM — Tenant context extension
// -----------------------------------------------------------------------------
// Wraps every Prisma operation in a transaction that first sets the
// `app.tenant_id` GUC via `SET LOCAL`. RLS policies on every domain table then
// evaluate that GUC and refuse to read/write across tenants.
//
// Known limitations (acceptable for MVP):
//   1. `$transaction` reuses a single connection per tx. If a callee also
//      calls `prisma.$transaction(...)` we end up with nested transactions,
//      which Postgres does not support — Prisma will savepoint the inner one,
//      so the SET LOCAL still binds to the outer tx. This works but every
//      request gets two round trips.
//   2. Async boundaries (e.g. fire-and-forget jobs, queues) lose the
//      AsyncLocalStorage context. Wrap them in `runWithTenant(tenantId, fn)`
//      at the producer.
//   3. Operations on tables WITHOUT `tenant_id` (tenants, permissions,
//      migrations) are passed through. Caller is responsible for not mixing
//      cross-tenant writes inside the same transaction.
//   4. We deliberately do NOT `FORCE` the GUC via `set_config(..., false)` —
//      `SET LOCAL` is automatically scoped to the transaction.
//
// Future work:
//   * Replace the `$allOperations` wrapper with a connection-pool-level hook
//     (pgBouncer's `app.tenant_id` setter, or a dedicated "TenantClient")
//     so we don't pay the extra transaction cost.
//   * Add a per-request "tenant fence" via Postgres' `RESET ROLE`-style
//     privilege sets so RLS cannot be bypassed by the application role.
// =============================================================================

import { AsyncLocalStorage } from 'node:async_hooks';
import { Prisma, PrismaClient } from '@prisma/client';

const tenantStorage = new AsyncLocalStorage<string>();

/**
 * Run `fn` with `tenantId` bound to the current async context. Every Prisma
 * call made inside `fn` will execute inside a transaction whose first
 * statement is `SET LOCAL app.tenant_id = $1`, so RLS policies see the right
 * tenant.
 */
export function runWithTenant<T>(tenantId: string, fn: () => Promise<T>): Promise<T> {
  return tenantStorage.run(tenantId, fn);
}

/** Read the tenant id bound to the current async context, or `undefined`. */
export function getCurrentTenantId(): string | undefined {
  return tenantStorage.getStore();
}

/** Read the tenant id or throw — useful inside deeply nested service code. */
export function requireTenantId(): string {
  const id = tenantStorage.getStore();
  if (!id) {
    throw new Error(
      'No tenant context bound. Wrap your entry point in runWithTenant(tenantId, fn).',
    );
  }
  return id;
}

// -----------------------------------------------------------------------------
// PrismaClient extension
// -----------------------------------------------------------------------------
//
// We build the extension against the *base* PrismaClient (no extension) so we
// can reach `$transaction` on `this` without recursion. The exported
// `prisma` is the extended client. Raw `$executeRawUnsafe` for `SET LOCAL` is
// safe because the value is sourced from the server-side AsyncLocalStorage
// store, never from user input.

const basePrisma =
  globalThis.__logicalisPrismaBase ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? ['warn', 'error']
        : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalThis.__logicalisPrismaBase = basePrisma;
}

// The "tenant-only" write/read operations we wrap. Reads/writes against
// `tenants` and `permissions` are intentionally excluded so the bootstrap
// path (looking up the tenant row to discover the GUC value) still works.
const TENANT_BYPASS_MODELS = new Set<string>(['Tenant', 'Permission']);

function isTenantBypass(args: { model?: string } | undefined): boolean {
  if (!args || typeof args.model !== 'string') return false;
  return TENANT_BYPASS_MODELS.has(args.model);
}

export const prisma = basePrisma.$extends({
  name: 'logicalis-tenant-context',
  query: {
    async $allOperations({ model, args, query }) {
      if (isTenantBypass({ model })) {
        return query(args);
      }

      const tenantId = tenantStorage.getStore();
      if (!tenantId) {
        // No tenant context bound. Either we are running a migration, a
        // superuser-level admin job, or the caller forgot runWithTenant.
        // In all of those cases we let the query through. RLS will then
        // refuse it (because the GUC is unset) UNLESS the connection role
        // is a BYPASSRLS role. The migration role is BYPASSRLS by
        // convention; the app role is not, so missing context becomes a
        // hard failure at runtime.
        return query(args);
      }

      // $transaction needs to call back into the same PrismaClient, but
      // `this` inside the extension callback is the base client. We use
      // basePrisma directly to avoid recursion through the extension.
      return basePrisma.$transaction(async (tx) => {
        // Parameterised via $executeRaw — never interpolate user input.
        // The value here is the server-side AsyncLocalStorage store.
        await tx.$executeRaw`SELECT set_config('app.tenant_id', ${tenantId}::text, true)`;
        return query(args);
      });
    },
  },
});

export type LogicalisPrisma = typeof prisma;

// Augment the global namespace so the singleton survives HMR in dev.
declare global {
  // eslint-disable-next-line no-var
  var __logicalisPrismaBase: PrismaClient<Prisma.PrismaClientOptions, never> | undefined;
}
