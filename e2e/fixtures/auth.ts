import { test as base, expect, APIRequestContext, Page } from '@playwright/test';

/**
 * Demo user catalogue — must match `scripts/seed.ts`. Kept here (rather than
 * imported from a shared package) so the e2e workspace stays self-contained.
 */
export type DemoRole = 'alice' | 'bob' | 'carol' | 'dave' | 'erin' | 'customer';

export const DEMO_USERS: Record<DemoRole, { email: string; displayName: string }> = {
  alice: { email: 'alice.sales@demo.logicalis', displayName: 'Alice Wang (销售)' },
  bob: { email: 'bob.presales@demo.logicalis', displayName: 'Bob Chen (售前)' },
  carol: { email: 'carol.pm@demo.logicalis', displayName: 'Carol Liu (PM)' },
  dave: { email: 'dave.impl@demo.logicalis', displayName: 'Dave Zhao (实施)' },
  erin: { email: 'erin.support@demo.logicalis', displayName: 'Erin Sun (售后)' },
  customer: { email: 'cust@acme.demo', displayName: 'ACME 客户' },
};

/**
 * We bypass Clerk's hosted UI in tests. The API exposes a development-only
 * `/test/login` endpoint that returns a signed session cookie scoped to the
 * demo tenant. The same cookie works for both web and portal because they
 * share the Clerk instance.
 */
async function devLogin(
  request: APIRequestContext,
  role: DemoRole,
  target: 'web' | 'portal',
): Promise<string> {
  const apiBase = process.env.API_BASE_URL ?? 'http://localhost:4000';
  const res = await request.post(`${apiBase}/test/login`, {
    data: { email: DEMO_USERS[role].email, target },
  });
  if (!res.ok()) {
    throw new Error(
      `dev login failed for ${role} on ${target}: ${res.status()} ${await res.text()}`,
    );
  }
  const body = await res.json();
  return body.cookie as string;
}

type AuthFixtures = {
  loginAs: (role: DemoRole, target?: 'web' | 'portal') => Promise<void>;
  currentUser: () => Promise<DemoRole>;
};

export const test = base.extend<AuthFixtures>({
  loginAs: async ({ page, context, request }, use) => {
    let loggedIn: DemoRole | null = null;
    const loginAs = async (role: DemoRole, target: 'web' | 'portal' = 'web') => {
      const cookie = await devLogin(request, role, target);
      const parsed = cookie.split(';')[0]; // strip attributes, keep name=value
      const [name, value] = parsed.split('=');
      await context.addCookies([
        {
          name,
          value,
          domain: new URL(target === 'portal'
            ? process.env.PORTAL_BASE_URL ?? 'http://localhost:3001'
            : process.env.WEB_BASE_URL ?? 'http://localhost:3000').hostname,
          path: '/',
          httpOnly: true,
          secure: false,
          sameSite: 'Lax',
        },
      ]);
      loggedIn = role;
      // Touch the home page so the session cookie is actually picked up
      // before the test starts interacting with the app.
      await page.goto(target === 'portal' ? '/projects' : '/');
      await expect(page.locator('body')).toBeVisible();
    };
    await use(loginAs);
    loggedIn = null;
  },
  currentUser: async ({}, use) => {
    await use(async () => {
      throw new Error('currentUser() must be set via loginAs() — use test.step to track it');
    });
  },
});

export { expect };

/** Convenience helper used by specs to assert the page is the right app shell. */
export async function assertLoggedInAs(page: Page, role: DemoRole): Promise<void> {
  await expect(page.getByRole('banner')).toContainText(DEMO_USERS[role].displayName, {
    timeout: 15_000,
  });
}