/**
 * HealthController — liveness + readiness probes for k8s / compose.
 *
 *  GET /api/health           — process is up (200 always when reachable)
 *  GET /api/health/live      — k8s-style liveness probe (200 always)
 *  GET /api/health/ready     — DB + Redis reachable; 503 if any down
 *
 * Marked `@Public()` so ClerkGuard does not block it.
 */

import { Controller, Get, HttpException, HttpStatus } from '@nestjs/common';
import { Public } from '../auth/auth.decorators.js';
import { HealthService, ReadinessReport } from './health.service.js';

@Controller('health')
@Public()
export class HealthController {
  constructor(private readonly healthSvc: HealthService) {}

  @Get()
  health() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('live')
  live() {
    return { status: 'live' };
  }

  @Get('ready')
  async ready(): Promise<ReadinessReport> {
    const report = await this.healthSvc.readiness();
    if (report.status !== 'ready') {
      // Surface the failure details in the body but use 503 to signal
      // load balancers / k8s that the pod should not receive traffic yet.
      throw new HttpException(report, HttpStatus.SERVICE_UNAVAILABLE);
    }
    return report;
  }
}