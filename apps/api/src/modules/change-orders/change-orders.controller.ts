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
import { ChangeOrdersService } from './change-orders.service.js';
import {
  approveChangeOrderSchema,
  createChangeOrderSchema,
  updateChangeOrderSchema,
  type ApproveChangeOrderDto,
  type CreateChangeOrderDto,
  type UpdateChangeOrderDto,
} from './dto/change-order.dto.js';

const listQuerySchema = z.object({
  projectId: z.string().min(1),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20),
});

@Controller('change-orders')
@UseGuards(ClerkGuard, RbacGuard)
export class ChangeOrdersController {
  constructor(private readonly svc: ChangeOrdersService) {}

  @Get()
  @RequirePermission('change_order', 'read')
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(listQuerySchema)) q: z.infer<typeof listQuerySchema>,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.list(user.tenantId, q.projectId, q.page, q.pageSize),
    );
  }

  @Get(':id')
  @RequirePermission('change_order', 'read')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.get(user.tenantId, id));
  }

  @Post()
  @RequirePermission('change_order', 'create')
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createChangeOrderSchema)) body: CreateChangeOrderDto,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.create(user.tenantId, body));
  }

  @Patch(':id')
  @RequirePermission('change_order', 'update')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateChangeOrderSchema)) body: UpdateChangeOrderDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.update(user.tenantId, id, body),
    );
  }

  @Post(':id/decision')
  @RequirePermission('change_order', 'approve')
  decide(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(approveChangeOrderSchema)) body: ApproveChangeOrderDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.approve(user.tenantId, id, body),
    );
  }

  @Delete(':id')
  @RequirePermission('change_order', 'delete')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.softDelete(user.tenantId, id));
  }
}