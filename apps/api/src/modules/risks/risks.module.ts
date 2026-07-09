import { Module } from '@nestjs/common';
import { RisksController } from './risks.controller.js';
import { RisksService } from './risks.service.js';
import { AuthModule } from '../../common/auth/auth.module.js';
import { RbacModule } from '../../common/rbac/rbac.module.js';

@Module({
  imports: [AuthModule, RbacModule],
  controllers: [RisksController],
  providers: [RisksService],
})
export class RisksModule {}