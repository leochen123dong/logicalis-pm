import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { runWithTenant } from '@logicalis/db';
import { ClerkGuard } from '../../common/auth/clerk.guard.js';
import { RbacGuard } from '../../common/rbac/rbac.guard.js';
import { RequirePermission } from '../../common/rbac/rbac.decorators.js';
import { CurrentUser, type AuthUser } from '../../common/auth/auth.decorators.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { OpportunitiesService } from './opportunities.service.js';
import {
  createOpportunitySchema,
  listOpportunitiesQuerySchema,
  transitionStageSchema,
  updateOpportunitySchema,
  type CreateOpportunityDto,
  type ListOpportunitiesQuery,
  type TransitionStageDto,
  type UpdateOpportunityDto,
} from './dto/opportunity.dto.js';

@Controller('opportunities')
@UseGuards(ClerkGuard, RbacGuard)
export class OpportunitiesController {
  constructor(private readonly svc: OpportunitiesService) {}

  @Get()
  @RequirePermission('opportunity', 'read')
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(listOpportunitiesQuerySchema)) query: ListOpportunitiesQuery,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.list(user.tenantId, query));
  }

  @Get(':id')
  @RequirePermission('opportunity', 'read')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.get(user.tenantId, id));
  }

  @Post()
  @RequirePermission('opportunity', 'create')
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createOpportunitySchema)) body: CreateOpportunityDto,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.create(user.tenantId, body));
  }

  @Patch(':id')
  @RequirePermission('opportunity', 'update')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateOpportunitySchema)) body: UpdateOpportunityDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.update(user.tenantId, id, body),
    );
  }

  @Post(':id/stage')
  @RequirePermission('opportunity', 'update')
  transitionStage(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(transitionStageSchema)) body: TransitionStageDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.transitionStage(user.tenantId, id, body),
    );
  }

  @Delete(':id')
  @RequirePermission('opportunity', 'delete')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.softDelete(user.tenantId, id));
  }
}