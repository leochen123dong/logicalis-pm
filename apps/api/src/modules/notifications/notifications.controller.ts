import {
  Controller,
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
import { NotificationsDomainService } from './notifications.service.js';

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

@Controller('notifications')
@UseGuards(ClerkGuard, RbacGuard)
export class NotificationsDomainController {
  constructor(private readonly svc: NotificationsDomainService) {}

  @Get()
  @RequirePermission('notification', 'read')
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(listQuerySchema)) q: z.infer<typeof listQuerySchema>,
  ) {
    return runWithTenant(user.tenantId, () =>
      this.svc.listForUser(user.tenantId, user.userId, q.page, q.pageSize),
    );
  }

  @Post(':id/read')
  @RequirePermission('notification', 'update')
  markRead(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return runWithTenant(user.tenantId, () =>
      this.svc.markRead(user.tenantId, id),
    );
  }
}