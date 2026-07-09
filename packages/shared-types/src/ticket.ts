/**
 * Ticket (售后工单) — DTO schemas.
 *
 * Tickets are the after-sales equivalent of issues. They have a
 * severity (P1..P4) and run through a full lifecycle from creation
 * to resolution and CSAT.
 */

import { z } from 'zod';

export const TICKET_SEVERITIES = ['P1', 'P2', 'P3', 'P4'] as const;
export const TICKET_SEVERITY_ZOD = z.enum(TICKET_SEVERITIES);
export type TicketSeverity = z.infer<typeof TICKET_SEVERITY_ZOD>;

export const TICKET_STATUSES = [
  'new',
  'triaged',
  'assigned',
  'in_progress',
  'waiting_customer',
  'waiting_vendor',
  'resolved',
  'closed',
  'cancelled',
] as const;

export const TICKET_STATUS_ZOD = z.enum(TICKET_STATUSES);
export type TicketStatus = z.infer<typeof TICKET_STATUS_ZOD>;

export const TICKET_SOURCES = [
  'portal',
  'email',
  'phone',
  'feishu_bot',
  'monitoring',
  'internal',
] as const;

export const TICKET_SOURCE_ZOD = z.enum(TICKET_SOURCES);
export type TicketSource = z.infer<typeof TICKET_SOURCE_ZOD>;

export const TicketCreateInput = z.object({
  customerId: z.string().uuid(),
  assetId: z.string().uuid().optional(),
  title: z.string().min(1).max(200),
  description: z.string().max(10000).optional(),
  severity: TICKET_SEVERITY_ZOD,
  source: TICKET_SOURCE_ZOD.default('portal'),
  contactName: z.string().max(100).optional(),
  contactPhone: z.string().max(50).optional(),
  contactEmail: z.string().email().optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
});
export type TicketCreateInput = z.infer<typeof TicketCreateInput>;

export const TicketUpdateInput = TicketCreateInput.partial().extend({
  status: TICKET_STATUS_ZOD.optional(),
  assigneeUserId: z.string().uuid().optional(),
  resolution: z.string().max(10000).optional(),
  resolvedAt: z.coerce.date().optional(),
  closedAt: z.coerce.date().optional(),
});
export type TicketUpdateInput = z.infer<typeof TicketUpdateInput>;

export const Ticket = TicketCreateInput.extend({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  code: z.string().regex(/^TKT-\d{4}-\d{5,}$/),
  status: TICKET_STATUS_ZOD,
  assigneeUserId: z.string().uuid().optional(),
  reporterUserId: z.string().uuid().optional(),
  resolution: z.string().max(10000).optional(),
  resolvedAt: z.coerce.date().optional(),
  closedAt: z.coerce.date().optional(),
  firstResponseAt: z.coerce.date().optional(),
  slaBreached: z.boolean().default(false),
  csatScore: z.number().int().min(1).max(5).optional(),
  csatComment: z.string().max(2000).optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullish(),
});
export type Ticket = z.infer<typeof Ticket>;