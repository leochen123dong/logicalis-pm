/**
 * Async-local-storage based request context.
 *
 * Why: NestJS interceptors execute *around* a handler, but Prisma's
 * `$extends({ query })` callback receives only the raw query — it does
 * NOT have access to Express' `req`. So we keep the current
 * `tenantId` / `userId` in an ALS store and let the Prisma extension
 * (see packages/db) read it on every query to inject `SET LOCAL
 * app.tenant_id = ...` automatically.
 *
 * This is the read-side of the contract; `tenant-context.interceptor.ts`
 * is the write-side (populates the store on every request).
 */

import { AsyncLocalStorage } from 'node:async_hooks';

export interface RequestContext {
  tenantId?: string;
  userId?: string;
  requestId?: string;
  /** Roles resolved from Clerk + DB lookup. */
  roles?: Array<{ role: string; projectId: string | null }>;
}

export const requestContext = new AsyncLocalStorage<RequestContext>();

export function currentContext(): RequestContext | undefined {
  return requestContext.getStore();
}

export function currentTenantId(): string | undefined {
  return requestContext.getStore()?.tenantId;
}

export function currentUserId(): string | undefined {
  return requestContext.getStore()?.userId;
}