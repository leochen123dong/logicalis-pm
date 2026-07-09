/**
 * PrismaModule — exposes the bare PrismaClient via DI for use by
 * jobs/processors and migration scripts.
 *
 * Domain services should NOT inject PrismaService directly; they
 * should `import { prisma, runWithTenant } from '@logicalis/db'`
 * so that RLS context is set per-query.
 */

import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}