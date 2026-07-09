/**
 * SSE controller — long-lived text/event-stream response.
 *
 * Each connected client gets one Subject bound to its user id. On
 * disconnect, Nest cancels the subscription and we free the Subject.
 */

import { Controller, Sse, MessageEvent } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ClerkGuard } from '../common/auth/clerk.guard.js';
import { RbacGuard } from '../common/rbac/rbac.guard.js';
import { CurrentUser, type AuthUser } from '../common/auth/auth.decorators.js';
import { UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service.js';

@ApiExcludeController()
@Controller('notifications')
@UseGuards(ClerkGuard, RbacGuard)
export class NotificationsSseController {
  constructor(private readonly svc: NotificationsService) {}

  @Sse('sse')
  sse(@CurrentUser() user: AuthUser): Observable<MessageEvent> {
    return this.svc.streamForUser(user.userId).pipe(
      map((m) => ({
        type: m.type,
        data: typeof m.data === 'string' ? m.data : JSON.stringify(m.data ?? {}),
        id: m.id,
      })),
    );
  }
}