/**
 * Contract DTOs.
 */

import { z } from 'zod';

export const createContractSchema = z.object({
  customerId: z.string().min(1),
  opportunityId: z.string().optional(),
  code: z.string().min(1).max(80),
  signedAt: z.coerce.date().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  totalCents: z.coerce.bigint().nonnegative().default(0n),
  currency: z.string().length(3).default('CNY'),
  paymentTerms: z.record(z.unknown()).optional(),
  slaTerms: z.record(z.unknown()).optional(),
  fileStorageKey: z.string().max(500).optional(),
  metadata: z.record(z.unknown()).optional(),
});
export type CreateContractDto = z.infer<typeof createContractSchema>;

export const updateContractSchema = createContractSchema.partial().omit({
  customerId: true,
  code: true,
});
export type UpdateContractDto = z.infer<typeof updateContractSchema>;

export const signContractSchema = z.object({
  signedAt: z.coerce.date().optional(),
  signerName: z.string().min(1).max(200),
  signerRole: z.string().max(120).optional(),
  fileStorageKey: z.string().max(500).optional(),
});
export type SignContractDto = z.infer<typeof signContractSchema>;

export const listContractsQuerySchema = z.object({
  customerId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20),
});
export type ListContractsQuery = z.infer<typeof listContractsQuerySchema>;