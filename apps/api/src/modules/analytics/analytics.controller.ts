import { Controller, Get, UseGuards } from '@nestjs/common';
import { runWithTenant } from '@logicalis/db';
import { ClerkGuard } from '../../common/auth/clerk.guard.js';
import { RbacGuard } from '../../common/rbac/rbac.guard.js';
import { RequirePermission } from '../../common/rbac/rbac.decorators.js';
import { CurrentUser, type AuthUser } from '../../common/auth/auth.decorators.js';
import { AnalyticsService } from './analytics.service.js';

@Controller('analytics')
@UseGuards(ClerkGuard, RbacGuard)
export class AnalyticsController {
  constructor(private readonly svc: AnalyticsService) {}

  @Get('dashboard')
  @RequirePermission('opportunity', 'read')
  dashboard(@CurrentUser() user: AuthUser) {
    return runWithTenant(user.tenantId, () => this.svc.dashboard(user.tenantId));
  }

  @Get('funnel')
  @RequirePermission('opportunity', 'read')
  funnel(@CurrentUser() user: AuthUser) {
    return runWithTenant(user.tenantId, () => this.svc.funnel(user.tenantId));
  }
}