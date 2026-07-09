import { Module } from '@nestjs/common';
import { ChangeOrdersController } from './change-orders.controller.js';
import { ChangeOrdersService } from './change-orders.service.js';
import { AuthModule } from '../../common/auth/auth.module.js';
import { RbacModule } from '../../common/rbac/rbac.module.js';

@Module({
  imports: [AuthModule, RbacModule],
  controllers: [ChangeOrdersController],
  providers: [ChangeOrdersService],
})
export class ChangeOrdersModule {}