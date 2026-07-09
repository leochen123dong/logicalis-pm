import { Module } from '@nestjs/common';
import { CustomersController } from './customers.controller.js';
import { CustomersService } from './customers.service.js';
import { AuthModule } from '../../common/auth/auth.module.js';
import { RbacModule } from '../../common/rbac/rbac.module.js';

@Module({
  imports: [AuthModule, RbacModule],
  controllers: [CustomersController],
  providers: [CustomersService],
})
export class CustomersModule {}