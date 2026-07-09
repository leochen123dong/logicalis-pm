import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright config for the Logicalis PM platform end-to-end tests.
 *
 * - Two projects target the two Next.js apps (employee web + customer portal).
 * - The shared API tests do NOT use a project — they run against the API base URL only.
 * - Run a single spec with: `pnpm test specs/04-pm-g1-handoff.spec.ts --project=web`
 */
export default defineConfig({
  testDir: './specs',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 1 : 2,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never', outputFolder: 'playwright-report' }]]
    : [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  outputDir: 'test-results',

  use: {
    baseURL: process.env.WEB_BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
  },

  expect: {
    timeout: 5_000,
  },

  // Run API-bound setup/teardown before any web project boots.
  globalSetup: require.resolve('./fixtures/global-setup.ts'),

  projects: [
    {
      name: 'web',
      testMatch: /.*\.spec\.ts/,
      testIgnore: /(portal|api-only|full-mvp-journey).*\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.WEB_BASE_URL ?? 'http://localhost:3000',
        channel: 'chrome',
      },
    },
    {
      name: 'portal',
      testMatch: /portal.*\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.PORTAL_BASE_URL ?? 'http://localhost:3001',
        channel: 'chrome',
      },
    },
    {
      name: 'full-journey',
      testMatch: /full-mvp-journey.*\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.WEB_BASE_URL ?? 'http://localhost:3000',
        channel: 'chrome',
      },
    },
  ],
});