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
import { ClerkGuard } from '../../common/auth/clerk.guard.js';
import { RbacGuard } from '../../common/rbac/rbac.guard.js';
import { RequirePermission } from '../../common/rbac/rbac.decorators.js';
import { CurrentUser, type AuthUser } from '../../common/auth/auth.decorators.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { runWithTenant } from '@logicalis/db';
import { CustomersService } from './customers.service.js';
import {
  createCustomerSchema,
  listCustomersQuerySchema,
  updateCustomerSchema,
  type CreateCustomerDto,
  type ListCustomersQuery,
  type UpdateCustomerDto,
} from './dto/customer.dto.js';

@Controller('customers')
@UseGuards(ClerkGuard, RbacGuard)
export class CustomersController {
  constructor(private readonly svc: CustomersService) {}

  @Get()
  @RequirePermission('customer', 'read')
  async list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(listCustomersQuerySchema)) query: ListCustomersQuery,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.list(user.tenantId, query));
  }

  @Get(':id')
  @RequirePermission('customer', 'read')
  async get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.get(user.tenantId, id));
  }

  @Post()
  @RequirePermission('customer', 'create')
  async create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createCustomerSchema)) body: CreateCustomerDto,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.create(user.tenantId, body));
  }

  @Patch(':id')
  @RequirePermission('customer', 'update')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateCustomerSchema)) body: UpdateCustomerDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.update(user.tenantId, id, body),
    );
  }

  @Delete(':id')
  @RequirePermission('customer', 'delete')
  async remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await runWithTenant(user.tenantId, () =>
      this.svc.softDelete(user.tenantId, id),
    );
    return { ok: true };
  }
}