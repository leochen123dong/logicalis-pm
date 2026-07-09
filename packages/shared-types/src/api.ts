/**
 * Standard API envelope & error shapes shared between API and clients.
 *
 * All API endpoints MUST wrap their payloads in `ApiResponse<T>` for
 * non-paginated responses, and `Paginated<T>` for list endpoints.
 * `ApiError` is the shape of the `error` field when `success === false`.
 */

import { z } from 'zod';

export const ApiError = z.object({
  code: z.string().min(1).max(100),
  message: z.string().min(1).max(2000),
  details: z.record(z.unknown()).optional(),
  traceId: z.string().optional(),
  fieldErrors: z
    .array(
      z.object({
        path: z.string(),
        message: z.string(),
        code: z.string().optional(),
      })
    )
    .optional(),
});
export type ApiError = z.infer<typeof ApiError>;

export const ApiSuccess = z.object({
  success: z.literal(true),
  data: z.unknown(),
  meta: z.record(z.unknown()).optional(),
});
export type ApiSuccess = z.infer<typeof ApiSuccess>;

export const ApiFailure = z.object({
  success: z.literal(false),
  error: ApiError,
});
export type ApiFailure = z.infer<typeof ApiFailure>;

export const ApiResponse = z.union([ApiSuccess, ApiFailure]);
export type ApiResponse<T = unknown> = { success: true; data: T; meta?: Record<string, unknown> } | ApiFailure;

export const Paginated = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    pageSize: z.number().int().positive().max(100),
    hasMore: z.boolean().optional(),
  });
export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore?: boolean;
};

export const PaginationQuery = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
  sortBy: z.string().max(50).optional(),
  sortDir: z.enum(['asc', 'desc']).default('desc'),
  q: z.string().max(200).optional(),
});
export type PaginationQuery = z.infer<typeof PaginationQuery>;

export const IdParam = z.object({
  id: z.string().uuid(),
});
export type IdParam = z.infer<typeof IdParam>;