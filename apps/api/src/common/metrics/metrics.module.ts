/**
 * MetricsModule — owns the Prometheus registry, the scrape controller,
 * and the per-request recorder. Wired globally in app.module.ts via
 * APP_INTERCEPTOR so every route (except /metrics and /health) emits
 * metrics without per-controller decoration.
 */

import { Global, Module } from '@nestjs/common';
import { MetricsController } from './metrics.controller.js';
import { MetricsService } from './metrics.service.js';
import { MetricsInterceptor } from './metrics.interceptor.js';

@Global()
@Module({
  controllers: [MetricsController],
  providers: [MetricsService, MetricsInterceptor],
  exports: [MetricsService, MetricsInterceptor],
})
export class MetricsModule {}