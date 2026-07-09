import { Module } from '@nestjs/common';
import { PhasesController } from './phases.controller.js';
import { PhasesService } from './phases.service.js';
import { AuthModule } from '../../common/auth/auth.module.js';
import { RbacModule } from '../../common/rbac/rbac.module.js';

@Module({
  imports: [AuthModule, RbacModule],
  controllers: [PhasesController],
  providers: [PhasesService],
})
export class PhasesModule {}