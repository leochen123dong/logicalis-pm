/**
 * Centralised, type-safe environment-variable access for the portal.
 *
 * Next.js 15 bakes env vars at build time. We validate them once at
 * boot so we get a clear error in dev instead of `undefined` slipping
 * through to a fetch.
 */

const requiredServerVars = [
  'CLERK_SECRET_KEY',
] as const;

const requiredPublicVars = [
  'NEXT_PUBLIC_API_URL',
  'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY',
] as const;

function read(name: string): string | undefined {
  // `process.env` is the canonical source in both the App Router runtime
  // and edge handlers. Strip accidental quotes from .env files.
  const raw = process.env[name];
  if (!raw) return undefined;
  return raw.replace(/^['"]|['"]$/g, '');
}

function readOrThrow(name: string): string {
  const v = read(name);
  if (!v) {
    throw new Error(
      `[env] Missing required env var: ${name}. ` +
        `Copy .env.example to apps/portal/.env.local and fill it in.`,
    );
  }
  return v;
}

export const env = {
  apiBaseUrl: read('NEXT_PUBLIC_API_URL') ?? 'http://localhost:4000',
  clerkPublishableKey:
    read('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY') ?? 'pk_test_REPLACE_ME',
  clerkSecretKey: read('CLERK_SECRET_KEY'),
  clerkWebhookSecret: read('CLERK_WEBHOOK_SECRET'),
  appName: read('NEXT_PUBLIC_APP_NAME') ?? 'Logicalis 客户门户',
};

/** Throw if any required env var is missing — call at module top-level. */
export function assertServerEnv(): void {
  for (const name of requiredServerVars) readOrThrow(name);
  for (const name of requiredPublicVars) readOrThrow(name);
}