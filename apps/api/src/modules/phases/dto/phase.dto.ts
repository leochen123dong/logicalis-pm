import { z } from 'zod';

export const phaseStatus = z.enum(['pending', 'in_progress', 'completed', 'skipped']);
export type PhaseStatus = z.infer<typeof phaseStatus>;

export const createPhaseSchema = z.object({
  projectId: z.string().min(1),
  templateCode: z.string().min(1).max(40),
  name: z.string().min(1).max(200),
  order: z.coerce.number().int().min(1),
  status: phaseStatus.default('pending'),
  plannedStartDate: z.coerce.date().optional(),
  plannedEndDate: z.coerce.date().optional(),
});
export type CreatePhaseDto = z.infer<typeof createPhaseSchema>;

export const updatePhaseSchema = createPhaseSchema.partial().omit({ projectId: true });
export type UpdatePhaseDto = z.infer<typeof updatePhaseSchema>;
