import { z } from 'zod';

export const ticketSeverity = z.enum(['P1', 'P2', 'P3', 'P4']);
export const ticketStatus = z.enum([
  'new',
  'triaged',
  'in_progress',
  'pending_customer',
  'resolved',
  'closed',
  'reopened',
]);

export const ticketSource = z.enum(['email', 'phone', 'portal', 'feishu', 'monitor']);

export const createTicketSchema = z.object({
  customerId: z.string().min(1),
  contractId: z.string().optional(),
  assetId: z.string().optional(),
  subject: z.string().min(1).max(200),
  descriptionMd: z.string().min(1).max(10_000),
  severity: ticketSeverity.default('P3'),
  source: ticketSource.default('portal'),
});
export type CreateTicketDto = z.infer<typeof createTicketSchema>;

export const updateTicketSchema = z.object({
  subject: z.string().min(1).max(200).optional(),
  descriptionMd: z.string().min(1).max(10_000).optional(),
  severity: ticketSeverity.optional(),
  assignedToUserId: z.string().optional(),
  status: ticketStatus.optional(),
});
export type UpdateTicketDto = z.infer<typeof updateTicketSchema>;

export const transitionTicketSchema = z.object({
  status: ticketStatus,
  noteMd: z.string().max(2000).optional(),
});
export type TransitionTicketDto = z.infer<typeof transitionTicketSchema>;
