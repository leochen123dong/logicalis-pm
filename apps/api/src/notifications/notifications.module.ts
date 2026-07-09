/**
 * NotificationsModule — wires SSE controller + service.
 *
 * NOTE: this is the platform notifications module (transport).
 * The user-facing REST notifications module lives under
 * `src/modules/notifications/` for the CRUD endpoints.
 */

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NotificationsService } from './notifications.service.js';
import { NotificationsSseController } from './notifications.sse.controller.js';
import { AuthModule } from '../common/auth/auth.module.js';
import { RbacModule } from '../common/rbac/rbac.module.js';

@Module({
  imports: [AuthModule, RbacModule, ConfigModule],
  controllers: [NotificationsSseController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}