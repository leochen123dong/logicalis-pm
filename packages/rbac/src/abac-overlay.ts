/**
 * ABAC overlay checks that run BEFORE the Casbin enforcer.
 *
 * Casbin's RBAC-with-domains model handles role + scope perfectly but
 * can't express "this user can only see resources owned by their own
 * customer". We bolt that on here as a deny-by-default gate so that a
 * `customer` role can never reach data belonging to another customer
 * even if a policy line was authored too loosely.
 */

import type { AccessContext, Resource } from './types.js';

/**
 * Resources that carry a `customer_id` and therefore require ABAC
 * customer isolation when the requester has the `customer` role.
 */
export const CUSTOMER_SCOPED_RESOURCES: ReadonlySet<Resource> = new Set<Resource>([
  'project',
  'document',
  'ticket',
  'milestone',
  'notification',
]);

/**
 * Reason returned by `evaluateAbac` so callers can log why a request
 * was denied without leaking internals to end-users.
 */
export type AbacDecision =
  | { allow: true }
  | { allow: false; reason: string };

/**
 * Evaluate ABAC rules for the given context.
 *
 * Returns `{ allow: true }` when no ABAC rule applies (the caller
 * should proceed to the Casbin check). Returns `{ allow: false }`
 * when the request must be rejected outright.
 */
export function evaluateAbac(ctx: AccessContext): AbacDecision {
  const isCustomer = ctx.roles.some((r) => r.role === 'customer');
  if (!isCustomer) {
    return { allow: true };
  }

  // Only enforce customer isolation for resources that carry a
  // customer_id. For all other resources we still allow Casbin to
  // decide (e.g. notification, project read).
  if (!CUSTOMER_SCOPED_RESOURCES.has(ctx.resource)) {
    return { allow: true };
  }

  // Both sides must be supplied for a definitive comparison.
  if (!ctx.resourceCustomerId || !ctx.userBoundCustomerId) {
    return {
      allow: false,
      reason:
        'customer role requires both resourceCustomerId and userBoundCustomerId for isolation check',
    };
  }

  if (ctx.resourceCustomerId !== ctx.userBoundCustomerId) {
    return {
      allow: false,
      reason: 'resource customer_id does not match user bound customer_id',
    };
  }

  return { allow: true };
}

/**
 * Convenience wrapper: returns true iff the ABAC overlay allows the
 * request through. Use this in tests; production code should use
 * the helpers in `helpers.ts` which wire this in automatically.
 */
export function abacAllows(ctx: AccessContext): boolean {
  return evaluateAbac(ctx).allow;
}