/**
 * MetricsController — exposes the Prometheus scrape endpoint.
 *
 *   GET /api/metrics
 *
 * Returns the standard `text/plain; version=0.0.4` exposition format
 * consumed by Prometheus / VictoriaMetrics / Grafana Agent. Public
 * because Prometheus scrapers don't carry Clerk JWTs — keep the
 * endpoint bound to an internal network via firewall / ingress rules
 * rather than authentication.
 */

import { Controller, Get, Header, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Public } from '../auth/auth.decorators.js';
import { MetricsService } from './metrics.service.js';

@Controller('metrics')
@Public()
export class MetricsController {
  constructor(private readonly metrics: MetricsService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  async scrape(@Res() res: Response): Promise<void> {
    const text = await this.metrics.register.metrics();
    res.set('Content-Type', this.metrics.register.contentType);
    res.send(text);
  }
}