/**
 * Re-export of ClerkGuard under a shorter name — kept separate so
 * controllers can write `@UseGuards(ClerkGuard, RbacGuard)` cleanly
 * without `import { ClerkGuard } from '../auth.guard'`.
 */

export { ClerkGuard } from './auth.guard.js';