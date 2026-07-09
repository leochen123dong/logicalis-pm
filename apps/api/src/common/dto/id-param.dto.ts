/**
 * Common path-param DTO: `{ id: '<uuid>' }`.
 */

import { z } from 'zod';

export const idParamSchema = z.object({
  id: z.string().min(1, 'id is required'),
});
export type IdParam = z.infer<typeof idParamSchema>;

export const projectIdParamSchema = z.object({
  projectId: z.string().min(1),
});
export type ProjectIdParam = z.infer<typeof projectIdParamSchema>;