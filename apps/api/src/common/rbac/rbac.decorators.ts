/**
 * RBAC decorators — declarative permissions attached to handlers.
 *
 *   @RequirePermission('opportunity', 'read')
 *
 * The matching `RbacGuard` reads these metadata keys via `Reflector`,
 * builds an `AccessContext` from `req.auth`, and calls `can()` from
 * `@logicalis/rbac`.
 */

import { SetMetadata } from '@nestjs/common';
import type { Resource, Action } from '@logicalis/rbac';

export const PERMISSION_KEY = 'rbac:permission';
export type PermissionTuple = readonly [Resource, Action];

export const RequirePermission = (resource: Resource, action: Action): MethodDecorator =>
  SetMetadata(PERMISSION_KEY, [resource, action] as PermissionTuple);