/**
 * Quote DTOs — Zod schemas + inferred TS types.
 *
 * Mirrors the `Quote` and `QuoteLineItem` tables in the Prisma schema.
 */

import { z } from 'zod';

export const quoteStatus = z.enum([
  'draft',
  'pending_approval',
  'sent',
  'accepted',
  'rejected',
  'expired',
]);
export type QuoteStatus = z.infer<typeof quoteStatus>;

export const createQuoteSchema = z.object({
  opportunityId: z.string().min(1),
  version: z.coerce.number().int().min(1).default(1),
  status: quoteStatus.default('draft'),
  validUntil: z.coerce.date().optional(),
  totalCents: z.coerce.bigint().nonnegative().default(0n),
  currency: z.string().length(3).default('CNY'),
  notes: z.string().max(5000).optional(),
  // Inline line items — the API exposes the same transactional boundary
  // the UI wants (create a quote with all rows in one call). The server
  // persists the parent and children in a single transaction.
  lineItems: z
    .array(
      z.object({
        sku: z.string().max(120).optional(),
        description: z.string().min(1).max(2000),
        qty: z.coerce.number().positive().default(1),
        unitCostCents: z.coerce.bigint().nonnegative().default(0n),
        unitPriceCents: z.coerce.bigint().nonnegative().default(0n),
        vendorCostCents: z.coerce.bigint().nonnegative().default(0n),
        sortOrder: z.coerce.number().int().default(0),
      }),
    )
    .default([]),
});
export type CreateQuoteDto = z.infer<typeof createQuoteSchema>;

export const updateQuoteSchema = z.object({
  status: quoteStatus.optional(),
  validUntil: z.coerce.date().optional(),
  totalCents: z.coerce.bigint().nonnegative().optional(),
  currency: z.string().length(3).optional(),
  notes: z.string().max(5000).optional(),
});
export type UpdateQuoteDto = z.infer<typeof updateQuoteSchema>;

export const submitForApprovalSchema = z.object({
  note: z.string().max(2000).optional(),
});
export type SubmitForApprovalDto = z.infer<typeof submitForApprovalSchema>;

export const approveQuoteSchema = z.object({
  decision: z.enum(['approve', 'reject']),
  note: z.string().max(2000).optional(),
});
export type ApproveQuoteDto = z.infer<typeof approveQuoteSchema>;

export const listQuotesQuerySchema = z.object({
  opportunityId: z.string().optional(),
  status: quoteStatus.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20),
});
export type ListQuotesQuery = z.infer<typeof listQuotesQuerySchema>;