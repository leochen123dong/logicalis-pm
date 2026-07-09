import { Module } from '@nestjs/common';
import { SolutionTemplatesController } from './solution-templates.controller.js';
import { SolutionTemplatesService } from './solution-templates.service.js';
import { AuthModule } from '../../common/auth/auth.module.js';
import { RbacModule } from '../../common/rbac/rbac.module.js';

@Module({
  imports: [AuthModule, RbacModule],
  controllers: [SolutionTemplatesController],
  providers: [SolutionTemplatesService],
  exports: [SolutionTemplatesService],
})
export class SolutionTemplatesModule {}