/**
 * Customer (客户) & Contact (联系人) — DTO schemas.
 *
 * A customer is the legal entity we sell to. A contact is a person at
 * that customer — they may or may not have portal access.
 */

import { z } from 'zod';

export const INDUSTRIES = [
  'finance',
  'manufacturing',
  'government',
  'education',
  'healthcare',
  'retail',
  'telecom',
  'energy',
  'transport',
  'other',
] as const;

export const INDUSTRY_ZOD = z.enum(INDUSTRIES);
export type Industry = z.infer<typeof INDUSTRY_ZOD>;

export const CustomerTier = z.enum(['strategic', 'key', 'standard', 'inactive']);
export type CustomerTier = z.infer<typeof CustomerTier>;

export const CustomerCreateInput = z.object({
  name: z.string().min(1).max(200),
  shortName: z.string().max(50).optional(),
  industry: INDUSTRY_ZOD.optional(),
  tier: CustomerTier.default('standard'),
  taxId: z.string().max(50).optional(),
  website: z.string().url().optional(),
  billingAddress: z.string().max(500).optional(),
  shippingAddress: z.string().max(500).optional(),
  notes: z.string().max(5000).optional(),
  customFields: z.record(z.unknown()).optional(),
});
export type CustomerCreateInput = z.infer<typeof CustomerCreateInput>;

export const CustomerUpdateInput = CustomerCreateInput.partial();
export type CustomerUpdateInput = z.infer<typeof CustomerUpdateInput>;

export const Customer = CustomerCreateInput.extend({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  ownerUserId: z.string().uuid().optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullish(),
});
export type Customer = z.infer<typeof Customer>;

export const ContactCreateInput = z.object({
  customerId: z.string().uuid(),
  fullName: z.string().min(1).max(100),
  title: z.string().max(100).optional(),
  department: z.string().max(100).optional(),
  email: z.string().email().optional(),
  phone: z.string().max(50).optional(),
  mobile: z.string().max(50).optional(),
  isPrimary: z.boolean().default(false),
  notes: z.string().max(2000).optional(),
});
export type ContactCreateInput = z.infer<typeof ContactCreateInput>;

export const ContactUpdateInput = ContactCreateInput.partial();
export type ContactUpdateInput = z.infer<typeof ContactUpdateInput>;

export const Contact = ContactCreateInput.extend({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullish(),
});
export type Contact = z.infer<typeof Contact>;