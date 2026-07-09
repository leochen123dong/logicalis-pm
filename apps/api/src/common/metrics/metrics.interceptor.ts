/**
 * MetricsInterceptor — records HTTP request count + duration for every
 * incoming request, labelled by method/route/status.
 *
 * Skip rules:
 *   - /metrics      — scraping this endpoint shouldn't pollute metrics.
 *   - /health/*     — k8s probes fire every few seconds; recording them
 *                     creates a misleading traffic profile.
 *
 * Route label uses `req.route?.path` (the registered pattern, e.g.
 * `/projects/:id`) rather than `req.originalUrl` so cardinality stays
 * bounded.
 */

import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import type { Request, Response } from 'express';
import { MetricsService } from './metrics.service.js';

const SKIP_PATHS = new Set([
  '/api/metrics',
  '/api/health',
  '/api/health/live',
  '/api/health/ready',
]);

function shouldSkip(originalUrl: string | undefined): boolean {
  if (!originalUrl) return true;
  // Strip query string so `/api/metrics?foo=bar` is still skipped.
  const path = originalUrl.split('?', 1)[0] ?? originalUrl;
  return SKIP_PATHS.has(path);
}

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metrics: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    if (shouldSkip(req.originalUrl)) {
      return next.handle();
    }

    const start = process.hrtime.bigint();
    const method = req.method;
    // Fall back to the raw URL if the route hasn't matched yet (404).
    const route =
      (req.route?.path as string | undefined) ??
      (req.baseUrl ? req.baseUrl + (req.path ?? '') : req.path) ??
      'unknown';

    return next.handle().pipe(
      tap({
        next: () => this.record(method, route, res.statusCode, start),
        error: () => this.record(method, route, res.statusCode || 500, start),
      }),
    );
  }

  private record(
    method: string,
    route: string,
    status: number,
    start: bigint,
  ): void {
    const statusLabel = String(status);
    const seconds = Number(process.hrtime.bigint() - start) / 1e9;
    this.metrics.httpRequestsTotal.inc({
      method,
      route,
      status: statusLabel,
    });
    this.metrics.httpRequestDuration.observe(
      { method, route, status: statusLabel },
      seconds,
    );
  }
}