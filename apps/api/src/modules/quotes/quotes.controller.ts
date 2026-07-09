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
import { QuotesService } from './quotes.service.js';
import {
  approveQuoteSchema,
  createQuoteSchema,
  listQuotesQuerySchema,
  updateQuoteSchema,
  type ApproveQuoteDto,
  type CreateQuoteDto,
  type ListQuotesQuery,
  type UpdateQuoteDto,
} from './dto/quote.dto.js';

@Controller('quotes')
@UseGuards(ClerkGuard, RbacGuard)
export class QuotesController {
  constructor(private readonly svc: QuotesService) {}

  @Get()
  @RequirePermission('quote', 'read')
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(listQuotesQuerySchema)) query: ListQuotesQuery,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.list(user.tenantId, query));
  }

  @Get(':id')
  @RequirePermission('quote', 'read')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.get(user.tenantId, id));
  }

  @Post()
  @RequirePermission('quote', 'create')
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createQuoteSchema)) body: CreateQuoteDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.create(user.tenantId, user.userId, body),
    );
  }

  @Patch(':id')
  @RequirePermission('quote', 'update')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateQuoteSchema)) body: UpdateQuoteDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.update(user.tenantId, id, body),
    );
  }

  @Delete(':id')
  @RequirePermission('quote', 'delete')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.softDelete(user.tenantId, id));
  }

  @Post(':id/submit-for-approval')
  @RequirePermission('quote', 'update')
  submitForApproval(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () =>
      this.svc.submitForApproval(user.tenantId, id),
    );
  }

  @Post(':id/approve')
  @RequirePermission('quote', 'approve')
  approve(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(approveQuoteSchema)) body: ApproveQuoteDto,
  ) {
    const isAdmin = (user.roles ?? []).some(
      (r) => r.role === 'tenant_admin' && r.projectId === null,
    );
    return runWithTenant(user.tenantId, () =>
      this.svc.approve(user.tenantId, user.userId, isAdmin, id, body),
    );
  }
}