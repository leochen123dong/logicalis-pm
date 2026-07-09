/**
 * RBAC mirror — Resource / Action / Permission enums.
 *
 * These mirror `@logicalis/rbac` so that web/portal/mobile can build
 * type-safe access checks without taking a runtime dependency on
 * Casbin. The runtime enforcer in `apps/api` is the source of truth;
 * these definitions exist for compile-time guarantees and for the
 * client to render UI affordances.
 */

import { z } from 'zod';

export const RBAC_RESOURCES = [
  'opportunity',
  'quote',
  'contract',
  'project',
  'phase',
  'milestone',
  'task',
  'risk',
  'issue',
  'change_order',
  'document',
  'asset',
  'license',
  'ticket',
  'sla',
  'csat',
  'user',
  'role',
  'permission',
  'audit',
  'customer',
  'contact',
  'solution',
  'integration',
  'notification',
  'webhook',
  'billing',
] as const;

export const RBAC_RESOURCE_ZOD = z.enum(RBAC_RESOURCES);
export type RbacResource = z.infer<typeof RBAC_RESOURCE_ZOD>;

export const RBAC_ACTIONS = [
  'create',
  'read',
  'update',
  'delete',
  'approve',
  'assign',
  'complete',
  'export',
  'manage',
  'resolve',
  'write',
] as const;

export const RBAC_ACTION_ZOD = z.enum(RBAC_ACTIONS);
export type RbacAction = z.infer<typeof RBAC_ACTION_ZOD>;

export const RbacPermission = z.string().regex(/^[a-z_]+:[a-z_]+$/, 'permission must be "<resource>:<action>"');
export type RbacPermission = z.infer<typeof RbacPermission>;

export const RoleBinding = z.object({
  role: z.enum([
    'sales',
    'pre_sales',
    'pm',
    'solution_architect',
    'implementer',
    'after_sales',
    'customer',
    'tenant_admin',
    'auditor',
  ]),
  projectId: z.string().uuid().nullish(),
});
export type RoleBinding = z.infer<typeof RoleBinding>;

export const AccessCheckRequest = z.object({
  userId: z.string().uuid(),
  tenantId: z.string().uuid(),
  resource: RBAC_RESOURCE_ZOD,
  action: RBAC_ACTION_ZOD,
  domain: z.string(),
  resourceCustomerId: z.string().uuid().optional(),
  userBoundCustomerId: z.string().uuid().optional(),
});
export type AccessCheckRequest = z.infer<typeof AccessCheckRequest>;