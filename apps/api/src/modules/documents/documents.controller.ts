import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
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
import { DocumentsService } from './documents.service.js';
import {
  approveDocumentSchema,
  createDocumentSchema,
  type ApproveDocumentDto,
  type CreateDocumentDto,
} from './dto/document.dto.js';

const presignSchema = z.object({
  filename: z.string().min(1).max(300),
});

const listQuerySchema = z.object({
  projectId: z.string().optional(),
  milestoneId: z.string().optional(),
});

@Controller('documents')
@UseGuards(ClerkGuard, RbacGuard)
export class DocumentsController {
  constructor(private readonly svc: DocumentsService) {}

  @Get()
  @RequirePermission('document', 'read')
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(listQuerySchema)) q: z.infer<typeof listQuerySchema>,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.list(user.tenantId, q));
  }

  @Get(':id')
  @RequirePermission('document', 'read')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.get(user.tenantId, id));
  }

  @Post('presign')
  @RequirePermission('document', 'create')
  presign(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(presignSchema)) body: z.infer<typeof presignSchema>,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.presignUpload(user.tenantId, body.filename),
    );
  }

  @Post()
  @RequirePermission('document', 'create')
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createDocumentSchema)) body: CreateDocumentDto,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.create(user.tenantId, body));
  }

  @Post(':id/decision')
  @RequirePermission('document', 'approve')
  decide(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(approveDocumentSchema)) body: ApproveDocumentDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.approve(user.tenantId, id, body),
    );
  }

  @Delete(':id')
  @RequirePermission('document', 'delete')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.softDelete(user.tenantId, id));
  }
}