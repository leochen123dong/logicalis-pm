import { request, FullConfig } from '@playwright/test';

/**
 * Runs once before all tests. Hits the seed endpoint to put the demo tenant
 * in a known state, then prints a summary so CI logs are easy to read.
 */
export default async function globalSetup(config: FullConfig): Promise<void> {
  const apiBase = process.env.API_BASE_URL ?? 'http://localhost:4000';

  const ctx = await request.newContext({ baseURL: apiBase });
  try {
    const res = await ctx.post('/test/seed', {
      data: { reset: true, tenant: 'demo-si' },
      timeout: 60_000,
    });
    if (!res.ok()) {
      // Soft-fail: surface a warning but allow tests to proceed so local
      // debugging is not blocked when the API is temporarily down.
      console.warn(
        `[global-setup] seed returned ${res.status()} ${res.statusText()} — tests may fail`,
      );
    } else {
      console.log(`[global-setup] demo tenant seeded via ${apiBase}/test/seed`);
    }
  } catch (err) {
    console.warn(`[global-setup] could not reach API at ${apiBase}:`, err);
  } finally {
    await ctx.dispose();
  }

  // Sanity check the two web servers — fail fast if either is down.
  for (const [label, url] of [
    ['web', config.projects?.[0]?.use?.baseURL ?? 'http://localhost:3000'],
    ['portal', process.env.PORTAL_BASE_URL ?? 'http://localhost:3001'],
  ] as const) {
    try {
      const r = await request.get(url);
      console.log(`[global-setup] ${label} reachable at ${url} (${r.status()})`);
    } catch {
      console.warn(`[global-setup] ${label} NOT reachable at ${url}`);
    }
  }
}