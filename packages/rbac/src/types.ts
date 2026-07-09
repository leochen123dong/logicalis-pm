/**
 * Public type definitions for the @logicalis/rbac package.
 *
 * These types are the source of truth for the role / resource / action
 * vocabulary used across the Logicalis PM platform. Both the Casbin
 * policy CSV and the runtime helpers consume them.
 */

/**
 * The 9 business roles supported by Logicalis PM.
 *
 * Roles are intentionally modelled as a closed set so that typo'd strings
 * can be caught at the TypeScript boundary. If a new role is added it
 * MUST be appended here AND a new policy block added to
 * `policies/policies.csv`.
 */
export const ROLES = [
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

export type Role = (typeof ROLES)[number];

/**
 * Resources that exist in the platform. The list is intentionally
 * exhaustive so that policy authors don't invent resources ad-hoc.
 */
export const RESOURCES = [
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
  'solution_template',
  'integration',
  'notification',
  'webhook',
  'billing',
] as const;

export type Resource = (typeof RESOURCES)[number];

/**
 * Actions that can be performed against a resource. Note the
 * existence of compound actions (`manage`, `write`) — these are
 * intentionally broad and should only be granted to roles that
 * need them (pm, solution_architect, implementer, after_sales).
 */
export const ACTIONS = [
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

export type Action = (typeof ACTIONS)[number];

/**
 * A single role binding for a user. `projectId === null` means the
 * binding is global (tenant-wide). This is how a single user can be
 * `pm` on Project A but `implementer` on Project B.
 */
export interface RoleBinding {
  role: Role;
  /** null when the binding applies to the whole tenant. */
  projectId: string | null;
}

/**
 * The input shape for any access check. Callers must populate every
 * field — the enforcer is intentionally strict and will not infer
 * any defaults for you.
 *
 * `domain` is the scope of the *request*: `project:<id>` for a
 * project-scoped request, the tenant id for a tenant-scoped request.
 * The helpers transform this against each role binding.
 */
export interface AccessContext {
  userId: string;
  tenantId: string;
  roles: RoleBinding[];
  resource: Resource;
  action: Action;

  /**
   * The domain the caller is acting in. Use `project:<id>` when the
   * request targets a specific project, otherwise the tenant id.
   */
  domain: string;

  /**
   * ABAC: the `customer_id` of the resource being accessed.
   * Required when the request involves a customer-bound resource.
   */
  resourceCustomerId?: string;

  /**
   * ABAC: the `customer_id` the requesting user is bound to. For
   * the `customer` role this MUST equal `resourceCustomerId` for
   * access to be granted.
   */
  userBoundCustomerId?: string;
}