/**
 * AuditInterceptor — captures every mutating HTTP call and writes an
 * audit entry. Read-only calls (GET / HEAD / OPTIONS) are skipped.
 *
 * Hooked globally in AppModule via APP_INTERCEPTOR.
 */

import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import type { Request } from 'express';
import { AuditService } from './audit.service.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly audit: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const method = req.method.toUpperCase();
    if (!MUTATING_METHODS.has(method)) {
      return next.handle();
    }

    const tenantId = req.auth?.tenantId ?? req.tenantId ?? 'unknown';
    const actorUserId = req.auth?.userId;

    // Resource type comes from the controller class name, e.g.
    // `OpportunitiesController` → `opportunities`.
    const resourceType = `${context
      .getClass()
      .name.replace(/Controller$/, '')
      .toLowerCase()}`;
    const handlerName = context.getHandler().name;
    const resourceId = (req.params as Record<string, string>)?.id ?? 'n/a';

    return next.handle().pipe(
      tap({
        next: (responseBody) => {
          void this.audit.record({
            tenantId,
            actorUserId,
            action: `${resourceType}.${handlerName}`,
            resourceType,
            resourceId,
            before: req.body,
            after: responseBody,
            ip: req.ip,
            userAgent: req.headers['user-agent'],
            requestId: req.requestId,
          });
        },
        error: () => {
          // Failures still audit — we want to know who tried.
          void this.audit.record({
            tenantId,
            actorUserId,
            action: `${resourceType}.${handlerName}.error`,
            resourceType,
            resourceId,
            before: req.body,
            after: undefined,
            ip: req.ip,
            userAgent: req.headers['user-agent'],
            requestId: req.requestId,
          });
        },
      }),
    );
  }
}