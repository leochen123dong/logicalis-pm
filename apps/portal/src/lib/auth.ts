/**
 * Auth helpers for the portal.
 *
 * The portal lives in the same Clerk tenant as the staff web — we use
 * Clerk's `auth()` helper (App Router) to read the session and forward
 * the token to the API. We additionally guard the `/projects/*` and
 * `/tickets/*` routes with `customer`-role enforcement at the server
 * boundary so non-customer users get a polite 403 page.
 */

import { auth, currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import type { AuthContext } from '@logicalis/shared-types';

/**
 * Pull the Clerk session, look up the portal user record, and return
 * an `AuthContext` suitable for downstream API calls.
 *
 * On the server (RSC / Route Handler / Server Action), this function
 * forwards the bearer token. On the client, use `useAuth()` from
 * `@/hooks/useAuth` instead.
 */
export async function requireCustomer(): Promise<{
  userId: string;
  sessionId: string | undefined;
  token: string | null;
  getToken: () => Promise<string | null>;
}> {
  const { userId, sessionId, getToken } = await auth();

  if (!userId) {
    redirect('/sign-in');
  }

  const token = await getToken();

  return {
    userId,
    sessionId: sessionId ?? undefined,
    token,
    getToken,
  };
}

/**
 * Verifies that the signed-in user has the `customer` role. We call this
 * on the portal's `(portal)` layout — internal staff with another role
 * are bounced to a friendly "this is the customer portal" page instead
 * of being shown an empty list.
 */
export async function ensureCustomerRole(): Promise<{
  userId: string;
  email: string | null;
  fullName: string | null;
  roles: string[];
}> {
  const session = await auth();
  if (!session.userId) {
    redirect('/sign-in');
  }

  const user = await currentUser();
  const roles =
    (user?.publicMetadata as { roles?: string[] } | undefined)?.roles ?? [];

  if (!roles.includes('customer')) {
    // Not a customer — send them to the staff web if they happen to be
    // logged in with the wrong intent.
    redirect('http://localhost:3000/sign-in?reason=portal-only');
  }

  return {
    userId: session.userId,
    email: user?.primaryEmailAddress?.emailAddress ?? null,
    fullName: user?.fullName ?? user?.firstName ?? null,
    roles,
  };
}

/** Re-export the typed `AuthContext` for use in server actions. */
export type PortalAuthContext = AuthContext;