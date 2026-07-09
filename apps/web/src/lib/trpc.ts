/**
 * tRPC client placeholder.
 *
 * The API exposes REST endpoints today; we leave a tRPC seam here so the
 * client can be migrated incrementally without touching consumers.
 *
 * When the API switches to tRPC:
 *   1. `pnpm add @trpc/client @trpc/react-query @trpc/server`
 *   2. Create an `AppRouter` type export in `apps/api/src/trpc/router.ts`
 *   3. Replace this stub with a `createTRPCReact<AppRouter>()` hook
 */
export {};