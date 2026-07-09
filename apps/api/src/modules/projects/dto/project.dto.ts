import { z } from 'zod';

export const projectStatus = z.enum([
  'initiating',
  'designing',
  'procuring',
  'implementing',
  'testing',
  'accepted',
  'on_hold',
  'cancelled',
]);
export type ProjectStatus = z.infer<typeof projectStatus>;

export const projectHealth = z.enum(['on_track', 'at_risk', 'off_track']);
export type ProjectHealth = z.infer<typeof projectHealth>;

export const createProjectSchema = z.object({
  customerId: z.string().min(1),
  contractId: z.string().optional(),
  code: z.string().min(1).max(50),
  name: z.string().min(1).max(200),
  pmUserId: z.string().optional(),
  status: projectStatus.default('initiating'),
  health: projectHealth.default('on_track'),
  plannedStartDate: z.coerce.date().optional(),
  plannedEndDate: z.coerce.date().optional(),
  description: z.string().max(5000).optional(),
});
export type CreateProjectDto = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = createProjectSchema.partial();
export type UpdateProjectDto = z.infer<typeof updateProjectSchema>;

export const transitionStatusSchema = z.object({
  status: projectStatus,
  note: z.string().max(2000).optional(),
});
export type TransitionStatusDto = z.infer<typeof transitionStatusSchema>;

export const listProjectsQuerySchema = z.object({
  status: projectStatus.optional(),
  customerId: z.string().optional(),
  pmUserId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20),
});
export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>;