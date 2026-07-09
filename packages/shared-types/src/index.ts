/**
 * @logicalis/shared-types
 *
 * Single source of truth for the wire-format (DTO) between the API and
 * its three client apps. All schemas are Zod-first so the same schema
 * can be used for:
 *   - Runtime validation at the API boundary (NestJS pipes)
 *   - TypeScript type inference for both server and client
 *   - OpenAPI generation (via zod-to-openapi in apps/api)
 *
 * Conventions:
 *   - UUIDs use `z.string().uuid()`
 *   - All timestamps use `z.coerce.date()` so they accept ISO strings
 *     over the wire and yield `Date` in TS.
 *   - `passthrough()` is used on request bodies that may carry unknown
 *     fields (so we don't silently drop them during partial migrations).
 *   - Enums are exported as `const` tuples AND as `z.enum(...)` so the
 *     `as const` literal types can be reused without Zod runtime cost.
 */

export * from './api.js';
export * from './opportunity.js';
export * from './customer.js';
export * from './project.js';
export * from './milestone.js';
export * from './document.js';
export * from './risk.js';
export * from './ticket.js';
export * from './user.js';
export * from './rbac.js';
export * from './notification.js';