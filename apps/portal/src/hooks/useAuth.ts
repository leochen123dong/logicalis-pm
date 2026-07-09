'use client';

/**
 * Client-side auth hook.
 *
 * Thin wrapper around Clerk's `useUser()` + `useAuth()` that returns a
 * stable shape and exposes a `displayName` derived from the user's
 * Clerk profile — used by the top-bar user menu.
 */

import { useAuth as useClerkAuth, useUser } from '@clerk/nextjs';
import { useMemo } from 'react';

export type PortalAuth = {
  isSignedIn: boolean;
  isLoaded: boolean;
  userId: string | null;
  sessionId: string | null;
  email: string | null;
  fullName: string | null;
  displayName: string;
  initials: string;
  roles: string[];
  isCustomer: boolean;
  getToken: () => Promise<string | null>;
};

function pickDisplayName(input: {
  fullName: string | null;
  firstName: string | null;
  username: string | null;
  email: string | null;
}): string {
  if (input.fullName) return input.fullName;
  if (input.firstName) return input.firstName;
  if (input.username) return input.username;
  if (input.email) return input.email.split('@')[0]!;
  return '客户';
}

function pickInitials(input: {
  fullName: string | null;
  firstName: string | null;
  username: string | null;
  email: string | null;
}): string {
  const source =
    input.fullName ?? input.firstName ?? input.username ?? input.email ?? '';
  if (!source) return '客';
  // CJK: take the last 1–2 characters; Latin: take first letter of first two words.
  const isCjk = /[㐀-鿿]/.test(source);
  if (isCjk) return source.slice(-2);
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export function useAuth(): PortalAuth {
  const { isSignedIn, isLoaded, userId, sessionId, getToken } = useClerkAuth();
  const { user } = useUser();

  return useMemo<PortalAuth>(() => {
    const fullName = user?.fullName ?? null;
    const firstName = user?.firstName ?? null;
    const username = user?.username ?? null;
    const email = user?.primaryEmailAddress?.emailAddress ?? null;
    const roles =
      (user?.publicMetadata as { roles?: string[] } | undefined)?.roles ?? [];

    return {
      isSignedIn: isSignedIn ?? false,
      isLoaded,
      userId: userId ?? null,
      sessionId: sessionId ?? null,
      email,
      fullName,
      displayName: pickDisplayName({ fullName, firstName, username, email }),
      initials: pickInitials({ fullName, firstName, username, email }),
      roles,
      isCustomer: roles.includes('customer'),
      getToken,
    };
  }, [isSignedIn, isLoaded, userId, sessionId, user, getToken]);
}