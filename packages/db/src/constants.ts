// =============================================================================
// Logicalis PM — Enum constants
// -----------------------------------------------------------------------------
// These mirror the Prisma enums as `as const` arrays so callers can:
//   * use them in `switch` statements (the TS string-literal types Prisma
//     generates do not always narrow the way you want in a switch).
//   * iterate / render them in UI (e.g. dropdown options) without importing
//     the Prisma client runtime.
// Keep in sync with `prisma/schema.prisma`.
// =============================================================================

// ----- Sales & Commercial -----
export const OPPORTUNITY_STAGES = [
  'lead',
  'qualified',
  'proposal',
  'negotiation',
  'won',
  'lost',
] as const;
export type OpportunityStageConst = (typeof OPPORTUNITY_STAGES)[number];

export const QUOTE_STATUSES = [
  'draft',
  'pending_approval',
  'sent',
  'accepted',
  'rejected',
  'expired',
] as const;
export type QuoteStatusConst = (typeof QUOTE_STATUSES)[number];

// ----- Delivery -----
export const PROJECT_STATUSES = [
  'initiating',
  'designing',
  'procuring',
  'implementing',
  'testing',
  'accepted',
  'on_hold',
  'cancelled',
] as const;
export type ProjectStatusConst = (typeof PROJECT_STATUSES)[number];

export const PROJECT_HEALTH_VALUES = ['on_track', 'at_risk', 'off_track'] as const;
export type ProjectHealthConst = (typeof PROJECT_HEALTH_VALUES)[number];

export const MILESTONE_STATUSES = [
  'pending',
  'in_progress',
  'blocked',
  'completed',
  'waived',
] as const;
export type MilestoneStatusConst = (typeof MILESTONE_STATUSES)[number];

export const PHASE_STATUSES = ['pending', 'in_progress', 'completed', 'skipped'] as const;
export type PhaseStatusConst = (typeof PHASE_STATUSES)[number];

export const MILESTONE_GATES = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'NONE'] as const;
export type MilestoneGateConst = (typeof MILESTONE_GATES)[number];

export const TASK_STATUSES = [
  'todo',
  'in_progress',
  'blocked',
  'review',
  'done',
  'cancelled',
] as const;
export type TaskStatusConst = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const;
export type TaskPriorityConst = (typeof TASK_PRIORITIES)[number];

export const RISK_STATUSES = ['open', 'mitigating', 'closed', 'accepted'] as const;
export type RiskStatusConst = (typeof RISK_STATUSES)[number];

export const ISSUE_SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;
export type IssueSeverityConst = (typeof ISSUE_SEVERITIES)[number];

export const CHANGE_ORDER_STATUSES = [
  'draft',
  'pending',
  'approved',
  'rejected',
  'cancelled',
] as const;
export type ChangeOrderStatusConst = (typeof CHANGE_ORDER_STATUSES)[number];

// ----- Assets & Documents -----
export const ASSET_STATUSES = [
  'ordered',
  'received',
  'in_stock',
  'installed',
  'retired',
] as const;
export type AssetStatusConst = (typeof ASSET_STATUSES)[number];

export const LICENSE_STATUSES = ['active', 'expired', 'revoked', 'suspended'] as const;
export type LicenseStatusConst = (typeof LICENSE_STATUSES)[number];

export const DOCUMENT_STATUSES = [
  'draft',
  'in_review',
  'approved',
  'archived',
  'rejected',
] as const;
export type DocumentStatusConst = (typeof DOCUMENT_STATUSES)[number];

export const DOCUMENT_DECISIONS = ['approved', 'rejected'] as const;
export type DocumentDecisionConst = (typeof DOCUMENT_DECISIONS)[number];

// ----- After-sales -----
export const TICKET_STATUSES = [
  'new',
  'triaged',
  'in_progress',
  'pending_customer',
  'resolved',
  'closed',
  'reopened',
] as const;
export type TicketStatusConst = (typeof TICKET_STATUSES)[number];

export const TICKET_SEVERITIES = ['P1', 'P2', 'P3', 'P4'] as const;
export type TicketSeverityConst = (typeof TICKET_SEVERITIES)[number];

export const TICKET_SOURCES = ['email', 'phone', 'portal', 'feishu', 'monitor', 'api'] as const;
export type TicketSourceConst = (typeof TICKET_SOURCES)[number];

export const TICKET_EVENT_TYPES = [
  'created',
  'status_changed',
  'assigned',
  'commented',
  'attachment_added',
  'sla_warning',
  'sla_breach',
  'resolved',
  'closed',
  'reopened',
] as const;
export type TicketEventTypeConst = (typeof TICKET_EVENT_TYPES)[number];

export const SLA_BREACH_TYPES = ['response', 'resolution'] as const;
export type SlaBreachTypeConst = (typeof SLA_BREACH_TYPES)[number];

// ----- System -----
export const ROLE_SCOPES = ['global', 'project'] as const;
export type RoleScopeConst = (typeof ROLE_SCOPES)[number];

export const PERMISSION_ACTIONS = [
  'create',
  'read',
  'update',
  'delete',
  'approve',
  'assign',
  'complete',
  'export',
  'manage',
] as const;
export type PermissionActionConst = (typeof PERMISSION_ACTIONS)[number];

export const NOTIFICATION_CHANNELS = [
  'sse',
  'feishu',
  'dingtalk',
  'email',
  'in_app',
] as const;
export type NotificationChannelConst = (typeof NOTIFICATION_CHANNELS)[number];

export const NOTIFICATION_STATUSES = ['pending', 'sent', 'failed', 'read'] as const;
export type NotificationStatusConst = (typeof NOTIFICATION_STATUSES)[number];

export const WEBHOOK_STATUSES = ['pending', 'delivered', 'failed', 'dead_letter'] as const;
export type WebhookStatusConst = (typeof WEBHOOK_STATUSES)[number];

export const FILE_SCAN_STATUSES = ['pending', 'clean', 'infected', 'error'] as const;
export type FileScanStatusConst = (typeof FILE_SCAN_STATUSES)[number];

export const USER_STATUSES = ['active', 'suspended', 'deactivated'] as const;
export type UserStatusConst = (typeof USER_STATUSES)[number];

export const CUSTOMER_SIZES = ['sme', 'mid_market', 'enterprise', 'global'] as const;
export type CustomerSizeConst = (typeof CUSTOMER_SIZES)[number];

export const AUDIT_ACTIONS = [
  'create',
  'update',
  'delete',
  'login',
  'logout',
  'export',
  'approve',
  'reject',
  'assign',
  'permission_grant',
  'permission_revoke',
] as const;
export type AuditActionConst = (typeof AUDIT_ACTIONS)[number];

// =============================================================================
// Business constants
// =============================================================================

/** Severity → default response / resolution minutes for a baseline SLA. */
export const DEFAULT_SLA_MINUTES: Record<TicketSeverityConst, { response: number; resolution: number }> = {
  P1: { response: 15, resolution: 240 }, // 4h
  P2: { response: 60, resolution: 480 }, // 8h
  P3: { response: 240, resolution: 1440 }, // 24h
  P4: { response: 480, resolution: 4320 }, // 72h
};

/** Role codes shipped with the seed. Used as `Role.code`. */
export const SEED_ROLE_CODES = [
  'tenant_admin',
  'sales',
  'pre_sales',
  'solution_architect',
  'pm',
  'implementer',
  'after_sales',
  'auditor',
  'customer',
] as const;
export type SeedRoleCodeConst = (typeof SEED_ROLE_CODES)[number];

/** Project phases (template codes) used by the seed. */
export const STANDARD_PHASE_TEMPLATE_CODES = [
  'kickoff',
  'design',
  'procurement',
  'implementation',
  'testing',
  'handover',
] as const;
export type StandardPhaseTemplateCodeConst = (typeof STANDARD_PHASE_TEMPLATE_CODES)[number];
