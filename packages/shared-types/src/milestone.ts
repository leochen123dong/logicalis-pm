/**
 * Milestone (里程碑) & Gate (交接门) & RequiredArtifact — DTO schemas.
 *
 * Milestones represent checkpoints within a phase. Each may be a "gate"
 * (G1..G8) that requires customer e-signature to advance. The
 * `requiredArtifacts` array describes the documents a PM must upload
 * before the milestone can be completed.
 */

import { z } from 'zod';

export const GATE_CODES = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8'] as const;
export const GATE_CODE_ZOD = z.enum(GATE_CODES);
export type GateCode = z.infer<typeof GATE_CODE_ZOD>;

export const MILESTONE_STATUSES = [
  'pending',
  'in_progress',
  'blocked',
  'completed',
  'cancelled',
] as const;

export const MILESTONE_STATUS_ZOD = z.enum(MILESTONE_STATUSES);
export type MilestoneStatus = z.infer<typeof MILESTONE_STATUS_ZOD>;

export const RequiredArtifact = z.object({
  templateCode: z.string().min(1).max(50),
  name: z.string().min(1).max(200),
  required: z.boolean().default(true),
  assigneeUserId: z.string().uuid().optional(),
  notes: z.string().max(1000).optional(),
});
export type RequiredArtifact = z.infer<typeof RequiredArtifact>;

export const Gate = z.object({
  code: GATE_CODE_ZOD,
  label: z.string().min(1).max(100),
  customerSigned: z.boolean().default(false),
  signedByUserId: z.string().uuid().optional(),
  signedAt: z.coerce.date().optional(),
  signatureDocumentId: z.string().uuid().optional(),
});
export type Gate = z.infer<typeof Gate>;

export const MilestoneCreateInput = z.object({
  projectId: z.string().uuid(),
  phaseId: z.string().uuid().optional(),
  name: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  plannedDate: z.coerce.date().optional(),
  plannedEndDate: z.coerce.date().optional(),
  ownerUserId: z.string().uuid().optional(),
  gate: Gate.optional(),
  requiredArtifacts: z.array(RequiredArtifact).max(50).default([]),
  tags: z.array(z.string().max(50)).max(20).optional(),
});
export type MilestoneCreateInput = z.infer<typeof MilestoneCreateInput>;

export const MilestoneUpdateInput = MilestoneCreateInput.partial().extend({
  status: MILESTONE_STATUS_ZOD.optional(),
  actualDate: z.coerce.date().optional(),
  completionNote: z.string().max(2000).optional(),
});
export type MilestoneUpdateInput = z.infer<typeof MilestoneUpdateInput>;

export const Milestone = MilestoneCreateInput.extend({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  status: MILESTONE_STATUS_ZOD,
  actualDate: z.coerce.date().optional(),
  completionNote: z.string().max(2000).optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullish(),
});
export type Milestone = z.infer<typeof Milestone>;