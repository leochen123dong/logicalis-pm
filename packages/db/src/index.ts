// =============================================================================
// Logicalis PM — public surface of the @logicalis/db package
// -----------------------------------------------------------------------------
// Anything `apps/api` (or future `apps/web` server actions) needs to talk to
// Postgres comes from this barrel:
//   * `prisma` — the tenant-aware PrismaClient singleton.
//   * `runWithTenant` / `getCurrentTenantId` / `requireTenantId` — the
//     AsyncLocalStorage helpers for binding a tenant to an async context.
//   * The Prisma enums (re-exported for ergonomic imports).
//   * The `as const` business constants in `constants.ts`.
//
// We intentionally do NOT re-export every generated Prisma type here —
// downstream packages should `import { Prisma } from '@prisma/client'` for
// row types and `import type { ... } from '@prisma/client'` for model types.
// =============================================================================

export {
  prisma,
  runWithTenant,
  getCurrentTenantId,
  requireTenantId,
  type LogicalisPrisma,
} from './extensions/tenant-context.js';

export * from './constants.js';

// Re-export every Prisma enum so call sites can do
//   import { OpportunityStage } from '@logicalis/db';
// without depending on @prisma/client directly. The runtime values are the
// same — Prisma generates them as plain string enums.
export {
  OpportunityStage,
  QuoteStatus,
  ProjectStatus,
  ProjectHealth,
  MilestoneStatus,
  PhaseStatus,
  TaskStatus,
  TaskPriority,
  RiskStatus,
  IssueSeverity,
  ChangeOrderStatus,
  AssetStatus,
  LicenseStatus,
  DocumentStatus,
  DocumentDecision,
  TicketStatus,
  TicketSeverity,
  TicketSource,
  TicketEventType,
  SlaBreachType,
  RoleScope,
  PermissionAction,
  NotificationChannel,
  NotificationStatus,
  WebhookStatus,
  FileScanStatus,
  UserStatus,
  CustomerSize,
  AuditAction,
  Prisma,
} from '@prisma/client';
