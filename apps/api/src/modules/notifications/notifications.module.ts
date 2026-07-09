import { Module } from '@nestjs/common';
import { NotificationsDomainController } from './notifications.controller.js';
import { NotificationsDomainService } from './notifications.service.js';
import { AuthModule } from '../../common/auth/auth.module.js';
import { RbacModule } from '../../common/rbac/rbac.module.js';

@Module({
  imports: [AuthModule, RbacModule],
  controllers: [NotificationsDomainController],
  providers: [NotificationsDomainService],
})
export class NotificationsDomainModule {}