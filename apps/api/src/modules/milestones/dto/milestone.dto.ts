import { z } from 'zod';

export const milestoneStatus = z.enum(['pending', 'in_progress', 'completed', 'blocked', 'waived']);
export type MilestoneStatus = z.infer<typeof milestoneStatus>;

export const milestoneGate = z.enum([
  'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'NONE',
]);

export const createMilestoneSchema = z.object({
  projectId: z.string().min(1),
  phaseId: z.string().min(1),
  name: z.string().min(1).max(200),
  gate: milestoneGate.default('NONE'),
  status: milestoneStatus.default('pending'),
  dueDate: z.coerce.date().optional(),
  requiredArtifacts: z
    .array(
      z.object({
        templateCode: z.string().min(1),
        name: z.string().min(1),
        ownerRole: z.string().min(1),
      }),
    )
    .default([]),
  description: z.string().max(5000).optional(),
});
export type CreateMilestoneDto = z.infer<typeof createMilestoneSchema>;

export const updateMilestoneSchema = createMilestoneSchema.partial().omit({
  projectId: true,
  phaseId: true,
});
export type UpdateMilestoneDto = z.infer<typeof updateMilestoneSchema>;

export const completeMilestoneSchema = z.object({
  note: z.string().max(2000).optional(),
});
export type CompleteMilestoneDto = z.infer<typeof completeMilestoneSchema>;