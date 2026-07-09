import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { AuthModule as AuthCommonModule } from '../../common/auth/auth.module.js';
import { RbacModule } from '../../common/rbac/rbac.module.js';

@Module({
  imports: [AuthCommonModule, RbacModule],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthDomainModule {}