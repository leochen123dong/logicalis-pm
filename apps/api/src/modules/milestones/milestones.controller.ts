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
import { z } from 'zod';
import { runWithTenant } from '@logicalis/db';
import { ClerkGuard } from '../../common/auth/clerk.guard.js';
import { RbacGuard } from '../../common/rbac/rbac.guard.js';
import { RequirePermission } from '../../common/rbac/rbac.decorators.js';
import { CurrentUser, type AuthUser } from '../../common/auth/auth.decorators.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { MilestonesService } from './milestones.service.js';
import {
  completeMilestoneSchema,
  createMilestoneSchema,
  updateMilestoneSchema,
  type CompleteMilestoneDto,
  type CreateMilestoneDto,
  type UpdateMilestoneDto,
} from './dto/milestone.dto.js';

const listQuerySchema = z.object({ projectId: z.string().min(1) });

@Controller('milestones')
@UseGuards(ClerkGuard, RbacGuard)
export class MilestonesController {
  constructor(private readonly svc: MilestonesService) {}

  @Get()
  @RequirePermission('milestone', 'read')
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(listQuerySchema)) q: z.infer<typeof listQuerySchema>,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.listByProject(user.tenantId, q.projectId),
    );
  }

  @Get(':id')
  @RequirePermission('milestone', 'read')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.get(user.tenantId, id));
  }

  @Post()
  @RequirePermission('milestone', 'create')
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createMilestoneSchema)) body: CreateMilestoneDto,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.create(user.tenantId, body));
  }

  @Patch(':id')
  @RequirePermission('milestone', 'update')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateMilestoneSchema)) body: UpdateMilestoneDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.update(user.tenantId, id, body),
    );
  }

  @Post(':id/complete')
  @RequirePermission('milestone', 'complete')
  complete(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(completeMilestoneSchema)) body: CompleteMilestoneDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.complete(user.tenantId, id, body),
    );
  }

  @Delete(':id')
  @RequirePermission('milestone', 'delete')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.softDelete(user.tenantId, id));
  }
}