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
import { AssetsService } from './assets.service.js';
import {
  createAssetSchema,
  updateAssetSchema,
  type CreateAssetDto,
  type UpdateAssetDto,
} from './dto/asset.dto.js';

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20),
});

@Controller('assets')
@UseGuards(ClerkGuard, RbacGuard)
export class AssetsController {
  constructor(private readonly svc: AssetsService) {}

  @Get()
  @RequirePermission('asset', 'read')
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(listQuerySchema)) q: z.infer<typeof listQuerySchema>,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.list(user.tenantId, q.page, q.pageSize),
    );
  }

  @Get(':id')
  @RequirePermission('asset', 'read')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.get(user.tenantId, id));
  }

  @Post()
  @RequirePermission('asset', 'create')
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createAssetSchema)) body: CreateAssetDto,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.create(user.tenantId, body));
  }

  @Patch(':id')
  @RequirePermission('asset', 'update')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateAssetSchema)) body: UpdateAssetDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.update(user.tenantId, id, body),
    );
  }

  @Delete(':id')
  @RequirePermission('asset', 'delete')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.softDelete(user.tenantId, id));
  }
}