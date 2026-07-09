import { z } from 'zod';

export const changeOrderStatus = z.enum([
  'draft',
  'submitted',
  'approved',
  'rejected',
  'implemented',
]);
export const changeOrderImpact = z.enum(['low', 'medium', 'high']);

export const createChangeOrderSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().min(1).max(200),
  reason: z.string().max(5000).optional(),
  description: z.string().max(5000).optional(),
  scheduleImpactDays: z.coerce.number().int().default(0),
  costImpactCents: z.coerce.number().int().default(0),
  impact: changeOrderImpact.default('low'),
  requestedByUserId: z.string().optional(),
});
export type CreateChangeOrderDto = z.infer<typeof createChangeOrderSchema>;

export const updateChangeOrderSchema = createChangeOrderSchema.partial().omit({ projectId: true });
export type UpdateChangeOrderDto = z.infer<typeof updateChangeOrderSchema>;

export const approveChangeOrderSchema = z.object({
  decision: z.enum(['approve', 'reject']),
  note: z.string().max(2000).optional(),
});
export type ApproveChangeOrderDto = z.infer<typeof approveChangeOrderSchema>;