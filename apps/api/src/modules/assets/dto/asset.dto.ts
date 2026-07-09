import { z } from 'zod';

export const createAssetSchema = z.object({
  projectId: z.string().optional(),
  customerId: z.string().optional(),
  vendor: z.string().max(80).optional(),
  model: z.string().max(120).optional(),
  serialNumber: z.string().max(120).optional(),
  macAddress: z.string().max(40).optional(),
  site: z.string().max(200).optional(),
  firmware: z.string().max(80).optional(),
  warrantyEnd: z.coerce.date().optional(),
  metadata: z.record(z.unknown()).optional(),
});
export type CreateAssetDto = z.infer<typeof createAssetSchema>;

export const updateAssetSchema = createAssetSchema.partial();
export type UpdateAssetDto = z.infer<typeof updateAssetSchema>;