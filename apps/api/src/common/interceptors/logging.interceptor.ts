/**
 * LoggingInterceptor — wraps each request in a structured log line.
 *
 * We rely on `nestjs-pino` for the heavy lifting (it's bound globally
 * as an HTTP logger). This interceptor just adds a tiny bit of
 * request-scoped context (actor + tenant) and computes duration.
 */

import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import type { Request } from 'express';
import { Logger } from 'nestjs-pino';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: Logger) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const start = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          this.logger.log(
            {
              requestId: req.requestId,
              actor: req.auth?.userId,
              tenantId: req.auth?.tenantId,
              durationMs: Date.now() - start,
              url: req.originalUrl,
              method: req.method,
            },
            'request completed',
          );
        },
        error: () => {
          this.logger.warn(
            {
              requestId: req.requestId,
              actor: req.auth?.userId,
              tenantId: req.auth?.tenantId,
              durationMs: Date.now() - start,
              url: req.originalUrl,
              method: req.method,
            },
            'request failed',
          );
        },
      }),
    );
  }
}