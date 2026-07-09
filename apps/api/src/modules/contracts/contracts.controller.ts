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
import { ContractsService } from './contracts.service.js';
import {
  createContractSchema,
  listContractsQuerySchema,
  signContractSchema,
  updateContractSchema,
  type CreateContractDto,
  type ListContractsQuery,
  type SignContractDto,
  type UpdateContractDto,
} from './dto/contract.dto.js';

@Controller('contracts')
@UseGuards(ClerkGuard, RbacGuard)
export class ContractsController {
  constructor(private readonly svc: ContractsService) {}

  @Get()
  @RequirePermission('contract', 'read')
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(listContractsQuerySchema)) query: ListContractsQuery,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.list(user.tenantId, query));
  }

  @Get(':id')
  @RequirePermission('contract', 'read')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.get(user.tenantId, id));
  }

  @Post()
  @RequirePermission('contract', 'create')
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createContractSchema)) body: CreateContractDto,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.create(user.tenantId, body));
  }

  @Patch(':id')
  @RequirePermission('contract', 'update')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateContractSchema)) body: UpdateContractDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.update(user.tenantId, id, body),
    );
  }

  @Delete(':id')
  @RequirePermission('contract', 'delete')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.softDelete(user.tenantId, id));
  }

  @Post(':id/sign')
  @RequirePermission('contract', 'update')
  sign(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(signContractSchema)) body: SignContractDto,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.sign(user.tenantId, id, body));
  }
}