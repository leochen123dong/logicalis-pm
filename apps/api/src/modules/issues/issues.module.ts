import { Module } from '@nestjs/common';
import { IssuesController } from './issues.controller.js';
import { IssuesService } from './issues.service.js';
import { AuthModule } from '../../common/auth/auth.module.js';
import { RbacModule } from '../../common/rbac/rbac.module.js';

@Module({
  imports: [AuthModule, RbacModule],
  controllers: [IssuesController],
  providers: [IssuesService],
})
export class IssuesModule {}