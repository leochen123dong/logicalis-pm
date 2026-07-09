/**
 * High-level access-control helpers used by API guards and UI hooks.
 *
 * Flow:
 *   1. ABAC overlay (customer isolation) — deny by default.
 *   2. Filter the user's role bindings to those that match the
 *      request's domain. A `pm` on project A is NOT consulted when
 *      the request targets project B.
 *   3. For each remaining binding, ask Casbin to enforce the policy
 *      line `(role, binding-domain, resource, action)`.
 *   4. Allow if ANY remaining binding matches.
 */

import { evaluateAbac } from './abac-overlay.js';
import { getEnforcer } from './enforcer.js';
import { ForbiddenError } from './errors.js';
import type { AccessContext, RoleBinding } from './types.js';

export { ForbiddenError } from './errors.js';

/**
 * Build the Casbin domain string for a single role binding.
 *
 *   - project-scoped binding → "project:<id>"
 *   - tenant-wide binding    → the context's tenant id
 */
export function domainForBinding(binding: RoleBinding, tenantId: string): string {
  return binding.projectId ? `project:${binding.projectId}` : tenantId;
}

/**
 * True iff this binding applies to the request's domain.
 *
 * A binding is considered a match when the domain it produces equals
 * the request's `ctx.domain` field. This means a `pm` binding for
 * project A is filtered out when the request asks about project B.
 */
function bindingCoversDomain(binding: RoleBinding, ctx: AccessContext): boolean {
  return domainForBinding(binding, ctx.tenantId) === ctx.domain;
}

/**
 * Return true iff the request is allowed under the union of the
 * user's role bindings. Always returns false (never throws) for
 * empty role sets — unauthenticated callers go through `requireAuth`
 * upstream, not here.
 */
export async function can(ctx: AccessContext): Promise<boolean> {
  // 1. ABAC overlay — deny by default.
  const abac = evaluateAbac(ctx);
  if (!abac.allow) return false;

  // 2. Empty role set → deny.
  if (ctx.roles.length === 0) return false;

  // 3. Filter bindings to those that actually cover the request domain.
  const relevant = ctx.roles.filter((b) => bindingCoversDomain(b, ctx));
  if (relevant.length === 0) return false;

  // 4. Casbin check for each relevant binding.
  const e = await getEnforcer();
  for (const binding of relevant) {
    const domain = domainForBinding(binding, ctx.tenantId);
    // eslint-disable-next-line no-await-in-loop -- serialised by design, clearer error messages
    const allowed = await e.enforce(binding.role, domain, ctx.resource, ctx.action);
    if (allowed) return true;
  }
  return false;
}

/**
 * Throw `ForbiddenError` unless `can(ctx)` returns true. Use in API
 * route guards.
 */
export async function require(ctx: AccessContext): Promise<void> {
  if (await can(ctx)) return;
  throw new ForbiddenError(
    `User ${ctx.userId} is not allowed to ${ctx.action} ${ctx.resource} in ${ctx.domain}`,
  );
}

/**
 * Quick guard for endpoints that want to assert "the caller holds
 * this role in this domain" without going through the full
 * (resource, action) policy matrix.
 */
export async function requireRole(
  roles: RoleBinding[],
  role: RoleBinding['role'],
  tenantId: string,
  domain: string,
): Promise<void> {
  const matches = roles.some((r) => {
    if (r.role !== role) return false;
    return domainForBinding(r, tenantId) === domain;
  });
  if (!matches) {
    throw new ForbiddenError(`User is missing required role ${role} in ${domain}`);
  }
}