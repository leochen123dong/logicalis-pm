/**
 * Solution Template DTOs — Zod-first schemas for the 方案库 (Solution
 * Library) module.
 *
 * Architecture and BoQ skeleton are intentionally `JsonValue` — the template
 * registry is open-ended; specific shapes are documented in
 * `docs/architecture/solution-library.md` (TODO).
 */

import { z } from 'zod';

/**
 * Standard categories we recognise. The schema accepts arbitrary strings
 * too (so a tenant can add their own taxonomy) but this list powers the UI
 * filter dropdown.
 */
export const SOLUTION_CATEGORIES = [
  'Network',
  'Security',
  'Server',
  'Storage',
  'Collaboration',
  'Cloud',
  'Other',
] as const;
export type SolutionCategory = (typeof SOLUTION_CATEGORIES)[number];

/** A single BoQ line template. */
export const boqLineTemplateSchema = z.object({
  category: z.enum(['hardware', 'software', 'service']),
  sku: z.string().max(120).optional(),
  description: z.string().min(1).max(500),
  defaultQty: z.coerce.number().int().min(1).default(1),
  unitOfMeasure: z.string().min(1).max(20).default('台'),
  defaultUnitCostCents: z.coerce.number().int().nonnegative().default(0),
  defaultUnitPriceCents: z.coerce.number().int().nonnegative().default(0),
  vendor: z.string().max(120).optional(),
  sortOrder: z.coerce.number().int().default(0),
});
export type BoqLineTemplateDto = z.infer<typeof boqLineTemplateSchema>;

/** Architecture diagram payload (free-form JSON). */
export const architectureSchema = z
  .object({
    summary: z.string().max(2000).optional(),
    components: z
      .array(
        z.object({
          name: z.string().min(1).max(120),
          vendor: z.string().max(120).optional(),
          model: z.string().max(120).optional(),
          quantity: z.coerce.number().int().min(0).default(1),
          role: z.string().max(80).optional(),
          notes: z.string().max(500).optional(),
        }),
      )
      .default([]),
    diagramMarkdown: z.string().max(20_000).optional(),
  })
  .passthrough();
export type ArchitectureDto = z.infer<typeof architectureSchema>;

export const createSolutionTemplateSchema = z.object({
  name: z.string().min(1).max(200),
  category: z.string().min(1).max(60),
  description: z.string().max(5000).optional(),
  architecture: architectureSchema.optional(),
  /** Optional — when present, we also insert into boq_line_templates table. */
  boqLines: z.array(boqLineTemplateSchema).optional(),
});
export type CreateSolutionTemplateDto = z.infer<typeof createSolutionTemplateSchema>;

export const updateSolutionTemplateSchema = createSolutionTemplateSchema.partial();
export type UpdateSolutionTemplateDto = z.infer<typeof updateSolutionTemplateSchema>;

export const cloneSolutionTemplateSchema = z.object({
  /** Optional explicit version. If absent, derived as parent.version + 1. */
  version: z.coerce.number().int().min(1).optional(),
  /** Optional new name for the fork. */
  name: z.string().min(1).max(200).optional(),
});
export type CloneSolutionTemplateDto = z.infer<typeof cloneSolutionTemplateSchema>;

export const applySolutionTemplateSchema = z.object({
  opportunityId: z.string().uuid(),
  /**
   * Optional — if provided, we attach BoQ lines to this existing quote
   * (most common path). Otherwise we create a fresh `draft` quote on the
   * opportunity and use it.
   */
  quoteId: z.string().uuid().optional(),
  /**
   * Optional overrides per BoQ line (keyed by `solutionLine.sortOrder`).
   * Lets sales tweak unit prices before the template is applied.
   */
  overrides: z
    .record(
      z.string(),
      z
        .object({
          qty: z.coerce.number().int().min(0).optional(),
          unitPriceCents: z.coerce.number().int().nonnegative().optional(),
        })
        .partial(),
    )
    .optional(),
});
export type ApplySolutionTemplateDto = z.infer<typeof applySolutionTemplateSchema>;

export const listSolutionTemplatesQuerySchema = z.object({
  category: z.string().optional(),
  isLatest: z
    .union([z.literal('true'), z.literal('false')])
    .transform((v) => v === 'true')
    .optional(),
  q: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20),
});
export type ListSolutionTemplatesQuery = z.infer<typeof listSolutionTemplatesQuerySchema>;