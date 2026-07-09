/**
 * WorkflowsModule — exposes G1HandoffService + its controller.
 *
 * Phase 1: just G1. Phase 3 will introduce XState / Temporal.
 */

import { Module } from '@nestjs/common';
import { AuthModule } from '../common/auth/auth.module.js';
import { RbacModule } from '../common/rbac/rbac.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { G1HandoffService } from './g1-handoff.service.js';
import { G1HandoffController } from './g1-handoff.controller.js';

@Module({
  imports: [AuthModule, RbacModule, NotificationsModule],
  controllers: [G1HandoffController],
  providers: [G1HandoffService],
  exports: [G1HandoffService],
})
export class WorkflowsModule {}