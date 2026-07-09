# E2E Tests (Detox / Maestro)

This directory is reserved for end-to-end tests. We use **Maestro** for
flow-based smoke tests (login → tickets → resolve) and **Detox** for
the more rigorous regression suite (offline-mode, photo upload, etc.).

## Layout (planned)

```
e2e/
├── maestro/
│   ├── flows/
│   │   ├── login.yaml
│   │   ├── resolve-ticket.yaml
│   │   └── scan-asset.yaml
│   └── config.yaml
├── detox/
│   ├── e2e/
│   │   ├── auth.test.ts
│   │   ├── offline-queue.test.ts
│   │   └── ticket-detail.test.ts
│   └── config.ts
└── README.md
```

## Running (once configured)

```bash
# Maestro
maestro test e2e/maestro/flows/login.yaml

# Detox
pnpm --filter @logicalis/mobile detox test --configuration ios.sim.debug
```

## What's NOT here yet

- `maestro/init.sh` — set up the iOS simulator, install the dev build, seed Clerk + DB.
- `detox.config.ts` — wired up against Expo's `expo-dev-client`.
- A CI workflow that builds the `preview` profile, runs the suite on
  an Android emulator and an iOS simulator, then posts a summary to
  Feishu.
