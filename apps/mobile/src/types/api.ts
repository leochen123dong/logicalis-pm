/**
 * Mobile-specific API types.
 *
 * Re-exports the shared DTOs from `@logicalis/shared-types` and adds
 * a few mobile-only types: `Asset`, `WorkLog`, scanned-code payloads,
 * etc. When the API server catches up, these can move to the
 * shared-types package.
 */
export * from '@logicalis/shared-types';

import { z } from 'zod';

// ---------- Asset ----------

export const ASSET_CATEGORIES = [
  'switch',
  'router',
  'firewall',
  'server',
  'storage',
  'wireless_ap',
  'camera',
  'ups',
  'other',
] as const;

export const AssetCategory = z.enum(ASSET_CATEGORIES);
export type AssetCategory = z.infer<typeof AssetCategory>;

export const AssetWarranty = z.object({
  level: z.enum(['basic', 'next_business_day', '24x7', 'on_site']),
  start: z.coerce.date(),
  end: z.coerce.date(),
  provider: z.string().max(200).optional(),
});
export type AssetWarranty = z.infer<typeof AssetWarranty>;

export const ASSET_STATUSES = [
  'in_service',
  'in_stock',
  'in_repair',
  'retired',
  'rma',
] as const;
export const AssetStatus = z.enum(ASSET_STATUSES);
export type AssetStatus = z.infer<typeof AssetStatus>;

export const Asset = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  code: z.string(),
  serialNumber: z.string(),
  vendor: z.string(),
  model: z.string(),
  category: AssetCategory.optional(),
  status: AssetStatus.optional(),
  location: z.string().optional(),
  customerId: z.string().uuid().optional(),
  warranty: AssetWarranty.optional(),
  createdAt: z.coerce.date().optional(),
  updatedAt: z.coerce.date().optional(),
});
export type Asset = z.infer<typeof Asset>;

// ---------- WorkLog ----------

export const WorkLog = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  ticketId: z.string().uuid(),
  authorUserId: z.string().uuid().optional(),
  authorName: z.string().optional(),
  note: z.string(),
  photoCount: z.number().int().nonnegative().default(0),
  photos: z.array(z.string().url()).optional(),
  createdAt: z.coerce.date(),
});
export type WorkLog = z.infer<typeof WorkLog>;

// ---------- Local cache row shape ----------

/** Snake-case row in the SQLite cache for `tickets` table. */
export interface CachedTicketRow {
  id: string;
  code: string;
  title: string;
  description: string | null;
  severity: string;
  status: string;
  customer_id: string | null;
  customer_name: string | null;
  assignee_user_id: string | null;
  sla_breached: number;
  asset_id: string | null;
  created_at: string;
  updated_at: string;
  cached_at: string;
}

/** Wire-shape of a scanned barcode event. */
export interface ScanEvent {
  code: string;
  type: string;
  scannedAt: string;
}
