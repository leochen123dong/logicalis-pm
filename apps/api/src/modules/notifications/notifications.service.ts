import { Injectable } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type { PaginatedResult } from '../../common/dto/pagination.dto.js';

@Injectable()
export class NotificationsDomainService {
  /**
   * List historical notifications delivered to the current user.
   * The live stream lives in `/api/notifications/sse` (see
   * `src/notifications/`).
   */
  async listForUser(
    tenantId: string,
    userId: string,
    page = 1,
    pageSize = 20,
  ): Promise<PaginatedResult<unknown>> {
    const where = { tenantId, userId };
    const [data, total] = await prisma.$transaction([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.notification.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async markRead(
    _tenantId: string,
    id: string,
  ): Promise<unknown> {
    return prisma.notification.update({
      where: { id },
      data: { readAt: new Date() },
    });
  }
}