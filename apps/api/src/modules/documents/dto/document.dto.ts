import { z } from 'zod';

export const documentStatus = z.enum([
  'pending_scan',
  'clean',
  'infected',
  'pending_approval',
  'approved',
  'rejected',
]);

export const createDocumentSchema = z.object({
  projectId: z.string().min(1),
  milestoneId: z.string().optional(),
  templateCode: z.string().min(1).max(80),
  version: z.coerce.number().int().min(1).default(1),
  parentDocId: z.string().optional(),
  name: z.string().min(1).max(300),
  mimeType: z.string().min(1).max(120),
  size: z.coerce.number().int().nonnegative(),
  storageKey: z.string().min(1),
  sha256: z.string().length(64),
  metadata: z.record(z.unknown()).optional(),
});
export type CreateDocumentDto = z.infer<typeof createDocumentSchema>;

export const approveDocumentSchema = z.object({
  decision: z.enum(['approve', 'reject']),
  note: z.string().max(2000).optional(),
});
export type ApproveDocumentDto = z.infer<typeof approveDocumentSchema>;