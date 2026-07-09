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
import { TicketsService } from './tickets.service.js';
import {
  createTicketSchema,
  transitionTicketSchema,
  updateTicketSchema,
  type CreateTicketDto,
  type TransitionTicketDto,
  type UpdateTicketDto,
} from './dto/ticket.dto.js';

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(20),
});

@Controller('tickets')
@UseGuards(ClerkGuard, RbacGuard)
export class TicketsController {
  constructor(private readonly svc: TicketsService) {}

  @Get()
  @RequirePermission('ticket', 'read')
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(listQuerySchema)) q: z.infer<typeof listQuerySchema>,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.list(user.tenantId, q.page, q.pageSize),
    );
  }

  @Get(':id')
  @RequirePermission('ticket', 'read')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.get(user.tenantId, id));
  }

  @Post()
  @RequirePermission('ticket', 'create')
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createTicketSchema)) body: CreateTicketDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.create(user.tenantId, user.userId, body),
    );
  }

  @Patch(':id')
  @RequirePermission('ticket', 'update')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateTicketSchema)) body: UpdateTicketDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.update(user.tenantId, id, body),
    );
  }

  @Post(':id/transition')
  @RequirePermission('ticket', 'update')
  transition(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(transitionTicketSchema)) body: TransitionTicketDto,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.transition(user.tenantId, user.userId, id, body),
    );
  }

  @Delete(':id')
  @RequirePermission('ticket', 'delete')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () => this.svc.softDelete(user.tenantId, id));
  }
}