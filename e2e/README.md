# Logicalis PM — End-to-End Tests

This workspace contains the Playwright suite that exercises the full
Logicalis project-management lifecycle: 销售商机 → 立项 G1 → 文档审批 → 售后工单。

It covers both the employee web app (`:3000`) and the customer portal (`:3001`),
plus targeted API calls to assert server-side state where the UI is too coarse.

## Quick start

```bash
cd e2e
pnpm install
pnpm exec playwright install chromium   # one-time
pnpm test                                # run everything
```

### Useful commands

| Goal | Command |
| --- | --- |
| Run everything | `pnpm test` |
| Run one spec | `pnpm test specs/04-pm-g1-handoff.spec.ts` |
| Run by project | `pnpm test:web` / `pnpm test:portal` / `pnpm test:full` |
| Headed mode | `pnpm test:headed` |
| Step-through debug | `pnpm test:debug` |
| Watch UI | `pnpm test:ui` |
| Record selectors | `pnpm codegen` (web) / `pnpm codegen:portal` (portal) |
| View HTML report | `pnpm report` |
| CI mode (no retries fanout) | `pnpm test:ci` |

## Requirements

The suite assumes the dev stack is already running:

| Service | Port | Notes |
| --- | --- | --- |
| `apps/web` (Next.js employee app) | `3000` | `WEB_BASE_URL` |
| `apps/portal` (customer portal) | `3001` | `PORTAL_BASE_URL` |
| `apps/api` (NestJS) | `4000` | `API_BASE_URL` |
| Postgres 16 | `5432` | seeded via `/test/seed` |
| Redis 7 | `6379` | notification + queue broker |
| MinIO | `9000` | doc + attachment storage |
| ClamAV | `3310` | upload scan sidecar |
| OnlyOffice | `8080` | optional for HT-JL template rendering |

Bring them all up with `docker compose -f infra/docker-compose.yml up -d`,
then `pnpm dev` at the repo root.

### Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `WEB_BASE_URL` | `http://localhost:3000` | employee web base URL |
| `PORTAL_BASE_URL` | `http://localhost:3001` | customer portal base URL |
| `API_BASE_URL` | `http://localhost:4000` | NestJS API base URL |
| `CI` | unset | forces single worker + retries + GitHub reporter |

## Layout

```
e2e/
├── playwright.config.ts         # 3 projects: web / portal / full-journey
├── package.json
├── tsconfig.json
├── fixtures/
│   ├── global-setup.ts          # seeds demo tenant before any test
│   ├── auth.ts                  # loginAs(role, target) page fixture
│   └── api.ts                   # typed API client + seedDemoData()
├── specs/
│   ├── 01-sales-opportunity.spec.ts
│   ├── 02-presales-bid.spec.ts
│   ├── 03-sales-won-to-g1.spec.ts
│   ├── 04-pm-g1-handoff.spec.ts
│   ├── 05-pm-milestone-template.spec.ts
│   ├── 06-risk-management.spec.ts
│   ├── 07-customer-portal-ticket.spec.ts
│   ├── 08-after-sales-resolution.spec.ts
│   └── 99-full-mvp-journey.spec.ts
└── fixtures-data/               # docx/pdf blobs used by upload steps
```

## Test personas

The demo seed (managed by `scripts/seed.ts` + `/test/seed`) provisions six
deterministic users. Each spec logs in as the persona it needs:

| Role | Display name | Email |
| --- | --- | --- |
| `alice` | Alice Wang (销售) | alice.sales@demo.logicalis |
| `bob` | Bob Chen (售前) | bob.presales@demo.logicalis |
| `carol` | Carol Liu (PM) | carol.pm@demo.logicalis |
| `dave` | Dave Zhao (实施) | dave.impl@demo.logicalis |
| `erin` | Erin Sun (售后) | erin.support@demo.logicalis |
| `customer` | ACME 客户 | cust@acme.demo |

`loginAs(role, target)` swaps the Clerk session cookie via the dev-only
`POST /test/login` endpoint. In production builds that endpoint is removed
and specs will fail loudly — perfect guard against accidentally pointing
the suite at a real environment.

## Selector conventions

Specs use Playwright's recommended locators only:

- `getByRole('button', { name: '新建商机' })`
- `getByLabel('预计金额')`
- `getByText('当前阶段：Won')`
- `getByTestId('kanban-column-qualified')`

Chinese text is the source of truth — when the UI changes, update the labels
in the corresponding spec. No `.classname` or XPath selectors, ever.

## Spec dependencies

Most specs are self-healing: if the artefact they need doesn't exist, they
seed it via the API first (see `02-presales-bid.spec.ts`). Only the
following specs have a hard dependency:

| Spec | Needs | Fallback behaviour |
| --- | --- | --- |
| `04-pm-g1-handoff.spec.ts` | A project in `initiating` status | Calls `POST /opportunities/_fixture/won-project` to spin one up |
| `05-pm-milestone-template.spec.ts` | A project in `designing` status (L4 unlocked) | Throws if missing — must run after spec 04 |
| `06-risk-management.spec.ts` | Any project | Takes the most recent one |
| `08-after-sales-resolution.spec.ts` | An open P1 ticket | Auto-creates via `POST /tickets` |

The numbered specs are designed to run in order; the `99-full-mvp-journey`
spec runs the whole thing in one shot for demo / release-smoke purposes.

## CI integration

In GitHub Actions:

```yaml
- name: Install Playwright
  working-directory: e2e
  run: pnpm install && pnpm exec playwright install --with-deps chromium

- name: Run E2E
  working-directory: e2e
  run: pnpm test:ci
  env:
    CI: 1

- name: Upload Playwright report
  if: always()
  uses: actions/upload-artifact@v4
  with:
    name: playwright-report
    path: e2e/playwright-report
```

The report is uploaded even on failure so reviewers can inspect traces,
screenshots and videos. The trace file is at `playwright-report/data/*.zip`
inside that artifact.

## Debugging recipes

- **See what the spec saw** — open `playwright-report/index.html` after a
  run (`pnpm report`). Click a failing test → "Trace" → scrub the timeline.
- **Step through live** — `pnpm test:debug` opens the inspector; set a
  breakpoint in the spec and Playwright pauses right before the action.
- **Re-record selectors** — `pnpm codegen http://localhost:3000` opens a
  browser, click around, copy the generated snippet.
- **Inspect just one project** —
  `pnpm test specs/04-pm-g1-handoff.spec.ts --project=web --headed`
- **Run with verbose logs** — `DEBUG=pw:api pnpm test` shows every
  Playwright API call.

## Adding a new spec

1. Pick the next number in `specs/` (e.g. `09-…`).
2. Use the `loginAs` fixture from `fixtures/auth.ts` — never call Clerk
   directly.
3. Use the `api` client from `fixtures/api.ts` for server-side assertions.
4. Use `seedDemoData()` in `beforeEach` if the test mutates state.
5. Tag the test with `test.info().annotations` so CI summaries include the
   final state snapshot.
6. Use Playwright auto-wait; do not add explicit `waitForTimeout`.

## What this suite does NOT cover

- Mobile native app (Expo / React Native) — handled by a separate
  Detox / Maestro suite under `apps/mobile/e2e/`.
- Performance / load testing — handled by k6 scripts in `infra/load/`.
- Visual regression — add Percy / Chromatic snapshots if needed.
- Cross-tenant RLS fuzz testing — included as a single probe in spec 99;
  Phase 3 will expand to a dedicated property-based suite.