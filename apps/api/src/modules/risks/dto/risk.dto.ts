import { z } from 'zod';

export const riskSeverity = z.enum(['low', 'medium', 'high', 'critical']);
export const riskStatus = z.enum(['open', 'mitigating', 'closed', 'accepted']);

export const createRiskSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  severity: riskSeverity.default('medium'),
  likelihood: z.coerce.number().int().min(1).max(5).default(3),
  impact: z.coerce.number().int().min(1).max(5).default(3),
  ownerUserId: z.string().optional(),
  mitigation: z.string().max(5000).optional(),
  status: riskStatus.default('open'),
});
export type CreateRiskDto = z.infer<typeof createRiskSchema>;

export const updateRiskSchema = createRiskSchema.partial().omit({ projectId: true });
export type UpdateRiskDto = z.infer<typeof updateRiskSchema>;