/**
 * User (用户) & AuthContext (认证上下文) — DTO schemas.
 *
 * The 9 roles here MUST match `@logicalis/rbac`'s `ROLES` constant.
 * They are duplicated here to avoid a hard cross-package dependency
 * for purely-typed clients (mobile / portal).
 */

import { z } from 'zod';

export const USER_ROLES = [
  'sales',
  'pre_sales',
  'pm',
  'solution_architect',
  'implementer',
  'after_sales',
  'customer',
  'tenant_admin',
  'auditor',
] as const;

export const USER_ROLE_ZOD = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof USER_ROLE_ZOD>;

export const UserCreateInput = z.object({
  email: z.string().email(),
  fullName: z.string().min(1).max(100),
  phone: z.string().max(50).optional(),
  avatarUrl: z.string().url().optional(),
  department: z.string().max(100).optional(),
  title: z.string().max(100).optional(),
  timezone: z.string().max(50).default('Asia/Shanghai'),
  locale: z.string().max(10).default('zh-CN'),
  boundCustomerId: z.string().uuid().optional(),
  customFields: z.record(z.unknown()).optional(),
});
export type UserCreateInput = z.infer<typeof UserCreateInput>;

export const UserUpdateInput = UserCreateInput.partial().extend({
  isActive: z.boolean().optional(),
});
export type UserUpdateInput = z.infer<typeof UserUpdateInput>;

export const User = UserCreateInput.extend({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  isActive: z.boolean().default(true),
  lastLoginAt: z.coerce.date().optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullish(),
});
export type User = z.infer<typeof User>;

/**
 * The shape of the request-level auth context. The API server assembles
 * this from the Clerk session + DB lookup and exposes it via a request
 * decorator. Web/portal/mobile clients may also use a subset to render
 * UI affordances.
 */
export const AuthContext = z.object({
  userId: z.string().uuid(),
  tenantId: z.string().uuid(),
  roles: z.array(USER_ROLE_ZOD),
  boundCustomerId: z.string().uuid().optional(),
  sessionId: z.string().optional(),
  expiresAt: z.coerce.date().optional(),
});
export type AuthContext = z.infer<typeof AuthContext>;