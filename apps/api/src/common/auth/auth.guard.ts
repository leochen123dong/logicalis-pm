/**
 * ClerkGuard — verifies a Clerk JWT and populates `req.auth`.
 *
 * Skipped routes (health, webhooks) are public because they declare
 * `@Public()` (a custom decorator) on their handler OR are excluded
 * from the guard via `app.useGlobalGuards` (we chose the former).
 *
 * Note: the guard does NOT hit the database to resolve the internal
 * user. That happens lazily inside RbacGuard — keeps cold-start
 * latency low for public endpoints.
 */

import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AuthStrategy } from './auth.strategy.js';
import { IS_PUBLIC_KEY } from './auth.decorators.js';

@Injectable()
export class ClerkGuard implements CanActivate {
  constructor(
    private readonly strategy: AuthStrategy,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<Request>();
    const verified = await this.strategy.verify(req.headers.authorization);

    if (!verified) {
      throw new UnauthorizedException('Missing or invalid Clerk JWT');
    }

    // Minimal payload — RbacGuard will enrich with roles from DB.
    req.auth = {
      userId: verified.clerkUserId,
      tenantId: verified.tenantId,
      roles: [],
    };
    req.tenantId = verified.tenantId;
    req.userId = verified.clerkUserId;

    return true;
  }
}