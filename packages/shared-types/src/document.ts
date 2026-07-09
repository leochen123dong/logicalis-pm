/**
 * Document (文档) — DTO schemas.
 *
 * Documents are attached to projects / milestones / assets. They have
 * a template_code (e.g. "HT-JL-01-1"), a status lifecycle and a SHA256
 * hash for content integrity.
 */

import { z } from 'zod';

export const DOCUMENT_STATUSES = [
  'draft',
  'pending_review',
  'approved',
  'rejected',
  'archived',
] as const;

export const DOCUMENT_STATUS_ZOD = z.enum(DOCUMENT_STATUSES);
export type DocumentStatus = z.infer<typeof DOCUMENT_STATUS_ZOD>;

export const DOCUMENT_TEMPLATE_CODES = [
  'HT-JL-01-1',
  'HT-JL-02-1',
  'HT-JL-03-1',
  'HT-JL-04-2',
  'HT-JL-05-2',
  'HT-JL-06-2',
  'HT-JL-07-3',
  'HT-JL-08-4',
  'HT-JL-09-5',
  'HT-JL-10-6',
] as const;

export const DOCUMENT_TEMPLATE_CODE_ZOD = z.enum(DOCUMENT_TEMPLATE_CODES);
export type DocumentTemplateCode = z.infer<typeof DOCUMENT_TEMPLATE_CODE_ZOD>;

export const DocumentCreateInput = z.object({
  projectId: z.string().uuid().optional(),
  milestoneId: z.string().uuid().optional(),
  templateCode: z.string().min(1).max(50),
  name: z.string().min(1).max(200),
  version: z.string().max(20).default('1.0'),
  fileId: z.string().uuid().optional(),
  parentDocId: z.string().uuid().optional(),
  metadata: z.record(z.unknown()).optional(),
});
export type DocumentCreateInput = z.infer<typeof DocumentCreateInput>;

export const DocumentUpdateInput = DocumentCreateInput.partial().extend({
  status: DOCUMENT_STATUS_ZOD.optional(),
  rejectionReason: z.string().max(2000).optional(),
});
export type DocumentUpdateInput = z.infer<typeof DocumentUpdateInput>;

export const Document = DocumentCreateInput.extend({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  status: DOCUMENT_STATUS_ZOD,
  ownerUserId: z.string().uuid(),
  sha256: z.string().length(64).optional(),
  sizeBytes: z.number().int().nonnegative().optional(),
  approvedByUserId: z.string().uuid().optional(),
  approvedAt: z.coerce.date().optional(),
  rejectionReason: z.string().max(2000).optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullish(),
});
export type Document = z.infer<typeof Document>;