/**
 * Low-level Prisma client provider.
 *
 * IMPORTANT: this is the bare PrismaClient. It does NOT inject
 * `SET LOCAL app.tenant_id` — that's the responsibility of the
 * application code, which should import `prisma` and `runWithTenant`
 * from `@logicalis/db` instead of using this service.
 *
 * Why expose both:
 *  - migrations / seeding scripts use `PrismaService` directly (no RLS)
 *  - request-scoped code uses the workspace `prisma` + `runWithTenant`
 */

import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({
      log:
        process.env.NODE_ENV === 'production'
          ? ['error']
          : ['query', 'warn', 'error'],
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}