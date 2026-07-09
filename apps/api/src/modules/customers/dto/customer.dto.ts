/**
 * Customer DTOs — Zod schemas + inferred TS types.
 *
 * Used by the controller's ZodValidationPipe and by the service for
 * internal validation.
 */

import { z } from 'zod';

export const createCustomerSchema = z.object({
  name: z.string().min(1).max(200),
  industry: z.string().max(80).optional(),
  taxId: z.string().max(40).optional(),
  website: z.string().url().optional(),
  notes: z.string().max(2000).optional(),
  /** Free-form additional attributes (key/value) */
  attributes: z.record(z.unknown()).optional(),
});
export type CreateCustomerDto = z.infer<typeof createCustomerSchema>;

export const updateCustomerSchema = createCustomerSchema.partial();
export type UpdateCustomerDto = z.infer<typeof updateCustomerSchema>;

export const listCustomersQuerySchema = z.object({
  q: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20),
});
export type ListCustomersQuery = z.infer<typeof listCustomersQuerySchema>;