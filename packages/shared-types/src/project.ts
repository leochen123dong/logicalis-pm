/**
 * Project (项目) — DTO schemas.
 *
 * A project is created from a won Opportunity (G1 hand-off). It runs
 * through 7 lifecycle phases and carries a health indicator.
 */

import { z } from 'zod';

export const PROJECT_STATUSES = [
  'initiating',
  'designing',
  'procuring',
  'implementing',
  'testing',
  'accepted',
  'on_hold',
  'cancelled',
] as const;

export const PROJECT_STATUS_ZOD = z.enum(PROJECT_STATUSES);
export type ProjectStatus = z.infer<typeof PROJECT_STATUS_ZOD>;

export const PROJECT_HEALTHS = ['on_track', 'at_risk', 'off_track'] as const;
export const PROJECT_HEALTH_ZOD = z.enum(PROJECT_HEALTHS);
export type ProjectHealth = z.infer<typeof PROJECT_HEALTH_ZOD>;

export const ProjectCreateInput = z.object({
  opportunityId: z.string().uuid().optional(),
  customerId: z.string().uuid(),
  code: z
    .string()
    .min(3)
    .max(40)
    .regex(/^[A-Z0-9-]+$/, 'code must be uppercase alphanumeric with dashes'),
  name: z.string().min(1).max(200),
  contractAmountCents: z.number().int().nonnegative().optional(),
  currency: z.string().length(3).default('CNY'),
  plannedStartDate: z.coerce.date().optional(),
  plannedEndDate: z.coerce.date().optional(),
  pmUserId: z.string().uuid().optional(),
  description: z.string().max(10000).optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
  customFields: z.record(z.unknown()).optional(),
});
export type ProjectCreateInput = z.infer<typeof ProjectCreateInput>;

export const ProjectUpdateInput = ProjectCreateInput.partial().extend({
  status: PROJECT_STATUS_ZOD.optional(),
  health: PROJECT_HEALTH_ZOD.optional(),
  actualStartDate: z.coerce.date().optional(),
  actualEndDate: z.coerce.date().optional(),
  healthNote: z.string().max(2000).optional(),
});
export type ProjectUpdateInput = z.infer<typeof ProjectUpdateInput>;

export const Project = ProjectCreateInput.extend({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  status: PROJECT_STATUS_ZOD,
  health: PROJECT_HEALTH_ZOD,
  actualStartDate: z.coerce.date().optional(),
  actualEndDate: z.coerce.date().optional(),
  healthNote: z.string().max(2000).optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullish(),
});
export type Project = z.infer<typeof Project>;

export const ProjectMemberRole = z.enum([
  'pm',
  'solution_architect',
  'implementer',
  'qa',
  'observer',
]);
export type ProjectMemberRole = z.infer<typeof ProjectMemberRole>;

export const ProjectMemberCreateInput = z.object({
  userId: z.string().uuid(),
  role: ProjectMemberRole,
  allocationPercent: z.number().int().min(1).max(100).default(100),
  joinedAt: z.coerce.date().optional(),
  leftAt: z.coerce.date().optional(),
});
export type ProjectMemberCreateInput = z.infer<typeof ProjectMemberCreateInput>;

export const ProjectMember = ProjectMemberCreateInput.extend({
  id: z.string().uuid(),
  projectId: z.string().uuid(),
  tenantId: z.string().uuid(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
export type ProjectMember = z.infer<typeof ProjectMember>;