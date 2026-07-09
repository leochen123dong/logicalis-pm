import { z } from 'zod';

export const opportunityStage = z.enum([
  'lead',
  'qualified',
  'proposal',
  'negotiation',
  'won',
  'lost',
]);
export type OpportunityStage = z.infer<typeof opportunityStage>;

export const createOpportunitySchema = z.object({
  customerId: z.string().min(1),
  name: z.string().min(1).max(200),
  stage: opportunityStage.default('lead'),
  amountCents: z.coerce.number().int().nonnegative().default(0),
  currency: z.string().length(3).default('CNY'),
  expectedCloseDate: z.coerce.date().optional(),
  ownerUserId: z.string().optional(),
  description: z.string().max(5000).optional(),
  customFields: z.record(z.unknown()).optional(),
});
export type CreateOpportunityDto = z.infer<typeof createOpportunitySchema>;

export const updateOpportunitySchema = createOpportunitySchema.partial();
export type UpdateOpportunityDto = z.infer<typeof updateOpportunitySchema>;

export const transitionStageSchema = z.object({
  stage: opportunityStage,
  note: z.string().max(2000).optional(),
});
export type TransitionStageDto = z.infer<typeof transitionStageSchema>;

export const listOpportunitiesQuerySchema = z.object({
  stage: opportunityStage.optional(),
  customerId: z.string().optional(),
  q: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20),
});
export type ListOpportunitiesQuery = z.infer<typeof listOpportunitiesQuerySchema>;