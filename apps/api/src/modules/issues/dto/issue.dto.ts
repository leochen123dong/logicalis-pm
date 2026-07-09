import { z } from 'zod';

export const issueSeverity = z.enum(['low', 'medium', 'high', 'critical']);
export const issueStatus = z.enum(['open', 'investigating', 'fixing', 'resolved', 'closed']);

export const createIssueSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  severity: issueSeverity.default('medium'),
  reporterUserId: z.string().optional(),
  assigneeUserId: z.string().optional(),
  status: issueStatus.default('open'),
  resolution: z.string().max(5000).optional(),
});
export type CreateIssueDto = z.infer<typeof createIssueSchema>;

export const updateIssueSchema = createIssueSchema.partial().omit({ projectId: true });
export type UpdateIssueDto = z.infer<typeof updateIssueSchema>;