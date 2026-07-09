/**
 * Interceptor that runs every downstream handler inside
 * `runWithTenant(tenantId, …)` from `@logicalis/db`.
 *
 * The Prisma client extension inside `@logicalis/db` reads from
 * AsyncLocalStorage; by establishing the ALS scope here, every Prisma
 * query issued during this request automatically gets `SET LOCAL
 * app.tenant_id = '<current>'` issued by Postgres on its connection.
 *
 * NOTE: even when `req.tenantId` is undefined (e.g. health probes) we
 * still wrap the call so the extension sees a defined (if empty)
 * scope — without it, RLS-protected tables return zero rows.
 */

import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { runWithTenant } from '@logicalis/db';
import type { Request } from 'express';
import { requestContext } from './async-local-storage.js';

@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const tenantId = req.auth?.tenantId ?? req.tenantId;
    const userId = req.auth?.userId ?? req.userId;
    const roles = req.auth?.roles;
    const requestId = req.requestId;

    const store = { tenantId, userId, roles, requestId };

    // runWithTenant establishes the ALS scope AND injects SET LOCAL
    // before invoking the callback. Even when tenantId is undefined
    // we pass through — extension handles "no tenant" by skipping SET
    // LOCAL (queries against un-tenant-scoped tables succeed).
    return new Observable((subscriber) => {
      // Pass the object directly so the prisma extension can extract tenantId.
      // runWithTenant accepts string|object based on its overload.
      const cb = () => {
        requestContext.run(store, () => {
          next.handle().subscribe({
            next: (v) => subscriber.next(v),
            error: (e) => subscriber.error(e),
            complete: () => subscriber.complete(),
          });
        });
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (runWithTenant as any)(store, cb);
    });
  }
}