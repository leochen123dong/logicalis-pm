/**
 * RbacModule — provides RbacGuard and the role-resolution helper.
 *
 * The Casbin enforcer itself lives in `@logicalis/rbac`; we don't
 * re-export it here to avoid a circular dep.
 */

import { Module } from '@nestjs/common';
import { RbacGuard } from './rbac.guard.js';
import { RbacUserService } from './rbac-user.service.js';

@Module({
  providers: [RbacGuard, RbacUserService],
  exports: [RbacGuard, RbacUserService],
})
export class RbacModule {}