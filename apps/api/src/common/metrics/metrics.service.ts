/**
 * MetricsService — owns the Prometheus registry + custom metrics.
 *
 * Exposed as a singleton so the HTTP interceptor and the
 * MetricsController can both reach the same Counter / Histogram
 * instances. Default Node.js metrics (process_cpu, resident memory,
 * GC, event-loop lag) are collected automatically.
 */

import { Injectable } from '@nestjs/common';
import promClient from 'prom-client';

@Injectable()
export class MetricsService {
  readonly register: promClient.Registry;
  readonly httpRequestsTotal: promClient.Counter<'method' | 'route' | 'status'>;
  readonly httpRequestDuration: promClient.Histogram<
    'method' | 'route' | 'status'
  >;

  constructor() {
    // Use a fresh registry rather than the global default — easier to
    // scope, easier to test, no cross-contamination between test runs.
    this.register = new promClient.Registry();

    // Standard service metadata.
    this.register.setDefaultLabels({ service: 'logicalis-api' });

    // Default Node.js process metrics (CPU, RSS, heap, GC, event loop).
    promClient.collectDefaultMetrics({ register: this.register });

    this.httpRequestsTotal = new promClient.Counter({
      name: 'http_requests_total',
      help: 'Count of HTTP requests handled by the API.',
      labelNames: ['method', 'route', 'status'] as const,
      registers: [this.register],
    });

    // Buckets chosen to span a normal API (1ms .. 10s). The p95/p99
    // targets in the SLO doc are around 250ms; the long tail buckets
    // catch the rare slow path (DB write contention, MinIO upload, …).
    this.httpRequestDuration = new promClient.Histogram({
      name: 'http_request_duration_seconds',
      help: 'HTTP request duration in seconds.',
      labelNames: ['method', 'route', 'status'] as const,
      buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
      registers: [this.register],
    });
  }
}