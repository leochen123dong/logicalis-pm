/**
 * Auth decorators.
 *
 *   @Public()             — skip ClerkGuard entirely (health, webhooks)
 *   @CurrentUser()        — extract the resolved DB user from req.auth
 *   @Roles('pm','sales')  — coarse role assertion (used by tests)
 */

import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Request } from 'express';

export const IS_PUBLIC_KEY = 'auth:isPublic';
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);

export interface AuthUser {
  userId: string; // Clerk user id
  tenantId: string;
  internalUserId: string; // DB users.id (resolved by RbacGuard)
  roles: Array<{ role: string; projectId: string | null }>;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    const req = ctx.switchToHttp().getRequest<Request>();
    return (req.auth as unknown as AuthUser) ?? ({} as AuthUser);
  },
);

export const ROLES_KEY = 'auth:roles';
export const Roles = (...roles: string[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);