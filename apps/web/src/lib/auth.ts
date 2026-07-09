import { auth, currentUser } from '@clerk/nextjs/server';
import type { AuthContext } from '@logicalis/shared-types';

/**
 * Server-side helpers for retrieving the Clerk session. Only valid inside
 * Server Components, Route Handlers, and Middleware.
 */

export async function getAuthContext(): Promise<AuthContext | null> {
  const { userId, orgId, sessionId } = await auth();
  if (!userId) return null;

  const user = await currentUser();
  if (!user) return null;

  // The Clerk `orgId` maps 1:1 onto our `tenant_id` (single-org deployment).
  if (!orgId) return null;

  // Role lookup happens against the API; on the server we only need IDs.
  // The full `roles` array is hydrated client-side via /api/me.
  return {
    userId,
    tenantId: orgId,
    roles: [],
    sessionId: sessionId ?? undefined,
  };
}

export async function requireAuth(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    throw new Error('UNAUTHENTICATED');
  }
  return ctx;
}