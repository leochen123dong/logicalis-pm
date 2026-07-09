/**
 * RbacGuard — second guard in the chain (after ClerkGuard).
 *
 *  1. Resolves the internal DB user from the Clerk user id.
 *  2. Loads role bindings (project-scoped + tenant-scoped) for that
 *     user and stores them on `req.auth.roles`.
 *  3. Reads `@RequirePermission(resource, action)` metadata via
 *     Reflector and calls `can()` from `@logicalis/rbac`.
 *  4. On deny: 403 Forbidden (using `ForbiddenError` from rbac pkg).
 */

import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { can, ForbiddenError, type AccessContext, type RoleBinding } from '@logicalis/rbac';
import { PERMISSION_KEY, type PermissionTuple } from './rbac.decorators.js';
import { RbacUserService } from './rbac-user.service.js';

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly users: RbacUserService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const perm = this.reflector.getAllAndOverride<PermissionTuple>(PERMISSION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!perm) return true; // no @RequirePermission → guard is a no-op

    const req = context.switchToHttp().getRequest<Request>();
    const auth = req.auth;
    if (!auth) {
      throw new ForbiddenException('No auth context — ClerkGuard must run first');
    }

    const roles: RoleBinding[] = await this.users.resolveRoles(
      auth.tenantId,
      auth.userId,
    );

    // Mutate in place so downstream decorators (@CurrentUser) see roles.
    auth.roles = roles;

    const domain = req.params?.projectId
      ? `project:${req.params.projectId}`
      : auth.tenantId;

    const access: AccessContext = {
      userId: auth.userId,
      tenantId: auth.tenantId,
      roles,
      resource: perm[0],
      action: perm[1],
      domain,
    };

    try {
      if (await can(access)) return true;
    } catch (err) {
      if (err instanceof ForbiddenError) {
        throw new ForbiddenException(err.message);
      }
      throw err;
    }
    throw new ForbiddenException(`Not allowed to ${perm[1]} ${perm[0]}`);
  }
}