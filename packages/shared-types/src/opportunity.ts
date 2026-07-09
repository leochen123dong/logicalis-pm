/**
 * Opportunity (商机) — DTO schemas.
 *
 * An opportunity is owned by a sales rep, attached to a customer, and
 * progresses through the 6-stage funnel:
 *   lead → qualified → proposal → negotiation → won | lost
 */

import { z } from 'zod';

export const OPPORTUNITY_STAGES = [
  'lead',
  'qualified',
  'proposal',
  'negotiation',
  'won',
  'lost',
] as const;

export const OPPORTUNITY_STAGE_ZOD = z.enum(OPPORTUNITY_STAGES);
export type OpportunityStage = z.infer<typeof OPPORTUNITY_STAGE_ZOD>;

export const OpportunityCreateInput = z.object({
  customerId: z.string().uuid(),
  name: z.string().min(1).max(200),
  amountCents: z.number().int().nonnegative(),
  currency: z.string().length(3).default('CNY'),
  expectedCloseDate: z.coerce.date().optional(),
  source: z.string().max(100).optional(),
  notes: z.string().max(5000).optional(),
  customFields: z.record(z.unknown()).optional(),
});
export type OpportunityCreateInput = z.infer<typeof OpportunityCreateInput>;

export const OpportunityUpdateInput = OpportunityCreateInput.partial().extend({
  stage: OPPORTUNITY_STAGE_ZOD.optional(),
  lostReason: z.string().max(500).optional(),
  actualCloseDate: z.coerce.date().optional(),
});
export type OpportunityUpdateInput = z.infer<typeof OpportunityUpdateInput>;

export const Opportunity = OpportunityCreateInput.extend({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  stage: OPPORTUNITY_STAGE_ZOD,
  ownerUserId: z.string().uuid(),
  lostReason: z.string().max(500).optional(),
  actualCloseDate: z.coerce.date().optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullish(),
});
export type Opportunity = z.infer<typeof Opportunity>;