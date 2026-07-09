import { Module } from '@nestjs/common';
import { MilestonesController } from './milestones.controller.js';
import { MilestonesService } from './milestones.service.js';
import { AuthModule } from '../../common/auth/auth.module.js';
import { RbacModule } from '../../common/rbac/rbac.module.js';

@Module({
  imports: [AuthModule, RbacModule],
  controllers: [MilestonesController],
  providers: [MilestonesService],
})
export class MilestonesModule {}