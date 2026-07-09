/**
 * Root NestJS module — wires every domain module, every cross-cutting
 * concern (Config, Prisma, Auth, RBAC, Audit, Tenant context) and the
 * background workers (BullMQ) into one composition root.
 *
 * The order of `imports` matters for module init:
 *   1. ConfigModule (foundation for everything else)
 *   2. PrismaModule   (low-level DB, used by runWithTenant())
 *   3. Auth + RBAC + Audit + TenantContext (cross-cutting)
 *   4. Domain modules (can depend on cross-cutting)
 *   5. Jobs + Workflows (depend on domain)
 */

import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR, APP_FILTER } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { LoggerModule } from 'nestjs-pino';
import { ZodValidationPipe } from 'nestjs-zod';

import { AppConfigModule } from './config/config.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { TenantContextModule } from './common/tenant-context/tenant-context.module.js';
import { AuthModule } from './common/auth/auth.module.js';
import { RbacModule } from './common/rbac/rbac.module.js';
import { AuditModule } from './common/audit/audit.module.js';
import { HealthModule } from './common/health/health.module.js';
import { MetricsModule } from './common/metrics/metrics.module.js';
import { MetricsInterceptor } from './common/metrics/metrics.interceptor.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor.js';
import { TenantContextInterceptor } from './common/tenant-context/tenant-context.interceptor.js';

import { NotificationsModule } from './notifications/notifications.module.js';
import { JobsModule } from './jobs/jobs.module.js';
import { WorkflowsModule } from './workflows/workflows.module.js';

import { AuthDomainModule } from './modules/auth/auth.module.js';
import { CustomersModule } from './modules/customers/customers.module.js';
import { OpportunitiesModule } from './modules/opportunities/opportunities.module.js';
import { ProjectsModule } from './modules/projects/projects.module.js';
import { PhasesModule } from './modules/phases/phases.module.js';
import { MilestonesModule } from './modules/milestones/milestones.module.js';
import { TasksModule } from './modules/tasks/tasks.module.js';
import { RisksModule } from './modules/risks/risks.module.js';
import { IssuesModule } from './modules/issues/issues.module.js';
import { ChangeOrdersModule } from './modules/change-orders/change-orders.module.js';
import { DocumentsModule } from './modules/documents/documents.module.js';
import { AssetsModule } from './modules/assets/assets.module.js';
import { TicketsModule } from './modules/tickets/tickets.module.js';
import { NotificationsDomainModule } from './modules/notifications/notifications.module.js';
import { AnalyticsModule } from './modules/analytics/analytics.module.js';
import { WebhooksModule } from './modules/webhooks/webhooks.module.js';
import { SolutionTemplatesModule } from './modules/solution-templates/solution-templates.module.js';
import { QuotesModule } from './modules/quotes/quotes.module.js';
import { ContractsModule } from './modules/contracts/contracts.module.js';

@Module({
  imports: [
    AppConfigModule,
    EventEmitterModule.forRoot({ wildcard: true, delimiter: '.' }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? 'info',
        transport:
          process.env.NODE_ENV === 'production'
            ? undefined
            : {
                target: 'pino-pretty',
                options: { singleLine: true, translateTime: 'HH:MM:ss.l' },
              },
        redact: {
          paths: ['req.headers.authorization', 'req.headers.cookie', '*.password', '*.secret'],
          censor: '[REDACTED]',
        },
      },
    }),

    // Cross-cutting
    PrismaModule,
    TenantContextModule,
    AuthModule,
    RbacModule,
    AuditModule,
    HealthModule,
    MetricsModule,

    // Platform features
    NotificationsModule,
    JobsModule,
    WorkflowsModule,

    // Domain modules
    AuthDomainModule,
    CustomersModule,
    OpportunitiesModule,
    ProjectsModule,
    PhasesModule,
    MilestonesModule,
    TasksModule,
    RisksModule,
    IssuesModule,
    ChangeOrdersModule,
    DocumentsModule,
    AssetsModule,
    TicketsModule,
    NotificationsDomainModule,
    AnalyticsModule,
    WebhooksModule,
    SolutionTemplatesModule,
    QuotesModule,
    ContractsModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TenantContextInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: MetricsInterceptor,
    },
    {
      provide: APP_GUARD,
      // Default-deny guards are wired into individual controllers via
      // @UseGuards(ClerkGuard, RbacGuard). Global guard left out so
      // unauthenticated routes (health, webhooks) can pass through.
      useClass: class {} as never,
    },
    ZodValidationPipe,
  ],
})
export class AppModule {}