/**
 * THE CRITICAL MIDDLEWARE — single point where tenantId is read off the
 * request and stashed for downstream Prisma queries.
 *
 * Important:
 *  - We DO NOT issue `SET LOCAL app.tenant_id` here. That's done by the
 *    Prisma client extension in `@logicalis/db`, once per query, using
 *    the value placed in `AsyncLocalStorage` by the interceptor.
 *  - We ONLY allow authenticated requests through here to populate
 *    `tenantId`/`userId`. Public routes (health, webhooks) skip the
 *    middleware by being excluded at the module config layer.
 *  - The ClerkGuard (in `common/auth`) runs *before* this middleware
 *    and populates `req.auth`. If `req.auth` is missing, we pass through
 *    silently — the controller is responsible for handling "no auth".
 */

import { Injectable, NestMiddleware } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'node:crypto';

@Injectable()
export class TenantContextMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction): void {
    // Stamp a request id for log correlation; cheap insurance.
    req.requestId ??= (req.headers['x-request-id'] as string) ?? randomUUID();

    // If ClerkGuard already populated `req.auth`, project those fields
    // onto top-level request properties for ergonomics.
    if (req.auth?.tenantId) {
      req.tenantId = req.auth.tenantId;
      req.userId = req.auth.userId;
    }

    next();
  }
}