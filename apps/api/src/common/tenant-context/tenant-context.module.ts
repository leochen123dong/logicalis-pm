/**
 * TenantContextModule — registers the middleware on the Express layer
 * and exposes the interceptor as a global provider.
 *
 * NOTE: the interceptor is wired globally in app.module.ts via
 * APP_INTERCEPTOR; we only export it here so tests can override it.
 */

import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { TenantContextMiddleware } from './tenant-context.middleware.js';
import { TenantContextInterceptor } from './tenant-context.interceptor.js';

@Module({
  providers: [TenantContextInterceptor],
  exports: [TenantContextInterceptor],
})
export class TenantContextModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TenantContextMiddleware).forRoutes('*');
  }
}