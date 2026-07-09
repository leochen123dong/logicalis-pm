/**
 * Risk (风险) & Issue (问题) — DTO schemas.
 *
 * Risks are potential problems that may happen (with a probability and
 * impact). Issues are realized risks that need active management.
 */

import { z } from 'zod';

export const RISK_CATEGORIES = [
  'schedule',
  'budget',
  'scope',
  'technical',
  'resource',
  'external',
  'quality',
  'compliance',
  'other',
] as const;

export const RISK_CATEGORY_ZOD = z.enum(RISK_CATEGORIES);
export type RiskCategory = z.infer<typeof RISK_CATEGORY_ZOD>;

export const RISK_STATUSES = [
  'identified',
  'analyzing',
  'mitigating',
  'accepted',
  'closed',
  'realized',
] as const;

export const RISK_STATUS_ZOD = z.enum(RISK_STATUSES);
export type RiskStatus = z.infer<typeof RISK_STATUS_ZOD>;

export const RISK_IMPACTS = ['low', 'medium', 'high', 'critical'] as const;
export const RISK_IMPACT_ZOD = z.enum(RISK_IMPACTS);
export type RiskImpact = z.infer<typeof RISK_IMPACT_ZOD>;

export const RISK_PROBABILITIES = ['rare', 'unlikely', 'possible', 'likely', 'almost_certain'] as const;
export const RISK_PROBABILITY_ZOD = z.enum(RISK_PROBABILITIES);
export type RiskProbability = z.infer<typeof RISK_PROBABILITY_ZOD>;

export const RiskCreateInput = z.object({
  projectId: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  category: RISK_CATEGORY_ZOD,
  probability: RISK_PROBABILITY_ZOD,
  impact: RISK_IMPACT_ZOD,
  ownerUserId: z.string().uuid().optional(),
  mitigationPlan: z.string().max(5000).optional(),
  contingencyPlan: z.string().max(5000).optional(),
  dueDate: z.coerce.date().optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
});
export type RiskCreateInput = z.infer<typeof RiskCreateInput>;

export const RiskUpdateInput = RiskCreateInput.partial().extend({
  status: RISK_STATUS_ZOD.optional(),
  closedAt: z.coerce.date().optional(),
  closedNote: z.string().max(2000).optional(),
});
export type RiskUpdateInput = z.infer<typeof RiskUpdateInput>;

export const Risk = RiskCreateInput.extend({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  status: RISK_STATUS_ZOD,
  score: z.number().int().min(1).max(25).optional(),
  raisedByUserId: z.string().uuid(),
  closedAt: z.coerce.date().optional(),
  closedNote: z.string().max(2000).optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullish(),
});
export type Risk = z.infer<typeof Risk>;

export const IssueCreateInput = z.object({
  projectId: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  severity: RISK_IMPACT_ZOD,
  ownerUserId: z.string().uuid().optional(),
  dueDate: z.coerce.date().optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
});
export type IssueCreateInput = z.infer<typeof IssueCreateInput>;

export const IssueUpdateInput = IssueCreateInput.partial().extend({
  status: RISK_STATUS_ZOD.optional(),
  resolvedAt: z.coerce.date().optional(),
  resolutionNote: z.string().max(2000).optional(),
});
export type IssueUpdateInput = z.infer<typeof IssueUpdateInput>;

export const Issue = IssueCreateInput.extend({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  status: RISK_STATUS_ZOD,
  raisedByUserId: z.string().uuid(),
  resolvedAt: z.coerce.date().optional(),
  resolutionNote: z.string().max(2000).optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullish(),
});
export type Issue = z.infer<typeof Issue>;