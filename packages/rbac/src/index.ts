/**
 * Public entry point for @logicalis/rbac.
 *
 * Anything not re-exported here is considered package-internal and
 * may change without a major version bump.
 */

// Enforcer factory + reset hook (used by tests).
export { getEnforcer, resetEnforcer } from './enforcer.js';

// High-level access checks used by API route guards and UI hooks.
export { can, require, requireRole, domainForBinding } from './helpers.js';
export { ForbiddenError } from './errors.js';

// ABAC overlay — exposed so advanced callers can introspect the
// decision without re-implementing the customer-isolation rule.
export { evaluateAbac, abacAllows, CUSTOMER_SCOPED_RESOURCES } from './abac-overlay.js';

// Type vocabulary.
export {
  ROLES,
  RESOURCES,
  ACTIONS,
  type Role,
  type Resource,
  type Action,
  type RoleBinding,
  type AccessContext,
} from './types.js';

// Path constants — useful for callers that need to inspect the
// policy file (e.g. admin tooling that renders the matrix as a table).
export {
  PACKAGE_ROOT,
  MODEL_PATH,
  POLICY_PATH,
} from './paths.js';