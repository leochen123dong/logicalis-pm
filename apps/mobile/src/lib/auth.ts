/**
 * Auth helpers — bridge between Clerk's session and the rest of the
 * app. We cache the Clerk session JWT in a module-level variable so
 * the `api-client` can attach it as a bearer token without depending
 * on Clerk internals. The actual secure storage is handled by
 * `token-cache` from `@clerk/clerk-expo/token-cache` (used in the
 * root layout).
 */
import { useAuth } from '@clerk/clerk-expo';
import { useEffect } from 'react';

let cachedToken: string | null = null;

export function setAuthToken(token: string | null) {
  cachedToken = token;
}

export function getAuthToken(): string | null {
  return cachedToken;
}

/**
 * React hook that mirrors the current Clerk session token into
 * `cachedToken` so the `api-client` can read it synchronously.
 * Mount once near the top of the authenticated tree.
 */
export function useSyncAuthToken() {
  const { getToken, isSignedIn } = useAuth();
  useEffect(() => {
    let cancelled = false;
    if (!isSignedIn) {
      cachedToken = null;
      return;
    }
    void getToken().then((t) => {
      if (!cancelled) cachedToken = t;
    });
    return () => {
      cancelled = true;
    };
  }, [getToken, isSignedIn]);
}
