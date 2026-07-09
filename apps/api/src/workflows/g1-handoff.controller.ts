/**
 * G1-handoff controller — exposes the workflow over HTTP for ops /
 * debugging. The "normal" trigger is implicit when OpportunitiesService
 * marks an opportunity as `won`.
 */

import { Body, Controller, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import { ClerkGuard } from '../common/auth/clerk.guard.js';
import { RbacGuard } from '../common/rbac/rbac.guard.js';
import { RequirePermission } from '../common/rbac/rbac.decorators.js';
import { CurrentUser, type AuthUser } from '../common/auth/auth.decorators.js';
import { UseGuards } from '@nestjs/common';
import { G1HandoffService } from './g1-handoff.service.js';

const triggerSchema = z.object({
  opportunityId: z.string().min(1),
});

@Controller('workflows/g1-handoff')
@UseGuards(ClerkGuard, RbacGuard)
export class G1HandoffController {
  constructor(private readonly svc: G1HandoffService) {}

  @Post()
  @RequirePermission('project', 'create')
  async trigger(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(triggerSchema)) body: z.infer<typeof triggerSchema>,
  ) {
    const result = await this.svc.onOpportunityWon(body.opportunityId, user.tenantId);
    return result;
  }

  @Post('opportunity/:opportunityId')
  @RequirePermission('project', 'create')
  async triggerByParam(
    @CurrentUser() user: AuthUser,
    @Param('opportunityId') opportunityId: string,
  ) {
    return this.svc.onOpportunityWon(opportunityId, user.tenantId);
  }
}