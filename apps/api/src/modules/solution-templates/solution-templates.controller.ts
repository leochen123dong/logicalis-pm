/**
 * Solution Library REST controller.
 *
 *   GET    /api/solution-templates           — list with filters (category, isLatest, q)
 *   GET    /api/solution-templates/:id       — detail with BoQ lines + usage count
 *   POST   /api/solution-templates           — create
 *   PATCH  /api/solution-templates/:id       — update
 *   DELETE /api/solution-templates/:id       — soft delete
 *   POST   /api/solution-templates/:id/clone      — fork a new version
 *   POST   /api/solution-templates/:id/apply      — bind to an opportunity + copy BoQ
 *   GET    /api/solution-templates/:id/render-proposal — render .docx via docxtemplater
 *
 * Permissions:
 *   - read           : sales / pre_sales / solution_architect / pm / tenant_admin / auditor
 *   - write / manage : pre_sales / solution_architect / tenant_admin
 *
 * The render-proposal endpoint is `@Public()`-equivalent in the sense that it
 * returns binary content (not JSON), so we mark it so the global JSON
 * envelope isn't applied. We still require auth via ClerkGuard.
 */

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { runWithTenant } from '@logicalis/db';
import { ClerkGuard } from '../../common/auth/clerk.guard.js';
import { RbacGuard } from '../../common/rbac/rbac.guard.js';
import { RequirePermission } from '../../common/rbac/rbac.decorators.js';
import { CurrentUser, type AuthUser } from '../../common/auth/auth.decorators.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { SolutionTemplatesService } from './solution-templates.service.js';
import {
  applySolutionTemplateSchema,
  cloneSolutionTemplateSchema,
  createSolutionTemplateSchema,
  listSolutionTemplatesQuerySchema,
  updateSolutionTemplateSchema,
  type ApplySolutionTemplateDto,
  type CloneSolutionTemplateDto,
  type CreateSolutionTemplateDto,
  type ListSolutionTemplatesQuery,
  type UpdateSolutionTemplateDto,
} from './dto/solution-template.dto.js';

@Controller('solution-templates')
@UseGuards(ClerkGuard, RbacGuard)
export class SolutionTemplatesController {
  constructor(private readonly svc: SolutionTemplatesService) {}

  @Get()
  @RequirePermission('solution_template', 'read')
  list(
    @CurrentUser() user: AuthUser,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Query(new ZodValidationPipe(listSolutionTemplatesQuerySchema as any))
    query: ListSolutionTemplatesQuery,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.list(user.tenantId, query));
  }

  @Get(':id')
  @RequirePermission('solution_template', 'read')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.get(user.tenantId, id));
  }

  @Post()
  @RequirePermission('solution_template', 'write')
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createSolutionTemplateSchema)) body: CreateSolutionTemplateDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.create(user.tenantId, body),
    );
  }

  @Patch(':id')
  @RequirePermission('solution_template', 'write')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateSolutionTemplateSchema)) body: UpdateSolutionTemplateDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.update(user.tenantId, id, body),
    );
  }

  @Delete(':id')
  @RequirePermission('solution_template', 'manage')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.softDelete(user.tenantId, id));
  }

  @Post(':id/clone')
  @RequirePermission('solution_template', 'write')
  clone(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(cloneSolutionTemplateSchema)) body: CloneSolutionTemplateDto,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.clone(user.tenantId, id, body));
  }

  @Post(':id/apply')
  @RequirePermission('solution_template', 'read')
  apply(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(applySolutionTemplateSchema)) body: ApplySolutionTemplateDto,
  ) {
    return runWithTenant(user.tenantId, () => this.svc.apply(user.tenantId, id, body));
  }

  @Get(':id/render-proposal')
  @RequirePermission('solution_template', 'read')
  async renderProposal(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Res({ passthrough: false }) res: Response,
  ): Promise<void> {
    const result = await runWithTenant(user.tenantId, () =>
      this.svc.renderProposal(user.tenantId, id),
    );
    res.setHeader('Content-Type', result.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(result.filename)}"`,
    );
    res.setHeader('Content-Length', String(result.sizeBytes));
    if (result.sha256) res.setHeader('X-Content-SHA256', result.sha256);
    res.end(result.buffer);
  }
}