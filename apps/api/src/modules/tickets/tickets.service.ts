/**
 * TicketsService — Phase 2 module. Skeleton today, full SLA logic in
 * Phase 2 once the sla-monitor queue is fleshed out.
 */

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type {
  CreateTicketDto,
  TransitionTicketDto,
  UpdateTicketDto,
} from './dto/ticket.dto.js';
import type { PaginatedResult } from '../../common/dto/pagination.dto.js';

const TICKET_TRANSITIONS: Record<string, string[]> = {
  new: ['triaged'],
  triaged: ['in_progress', 'pending_customer'],
  in_progress: ['pending_customer', 'resolved'],
  pending_customer: ['in_progress', 'resolved'],
  resolved: ['closed', 'reopened'],
  closed: ['reopened'],
  reopened: ['in_progress'],
};

@Injectable()
export class TicketsService {
  async list(
    tenantId: string,
    page = 1,
    pageSize = 20,
  ): Promise<PaginatedResult<unknown>> {
    const where = { tenantId, deletedAt: null };
    const [data, total] = await prisma.$transaction([
      prisma.ticket.findMany({
        where,
        orderBy: [{ severity: 'asc' }, { createdAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { customer: true, assignedTo: true },
      }),
      prisma.ticket.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async get(tenantId: string, id: string): Promise<unknown> {
    const t = await prisma.ticket.findFirst({
      where: { tenantId, id, deletedAt: null },
      include: { events: { orderBy: { createdAt: 'asc' } }, customer: true },
    });
    if (!t) throw new NotFoundException(`Ticket ${id} not found`);
    return t;
  }

  async create(
    tenantId: string,
    createdByUserId: string,
    dto: CreateTicketDto,
  ): Promise<unknown> {
    const code = `T-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9999) + 1).padStart(4, '0')}`;
    return prisma.ticket.create({
      data: {
        tenantId,
        createdByUserId,
        code,
        status: 'new',
        ...dto,
      },
    });
  }

  async update(tenantId: string, id: string, dto: UpdateTicketDto): Promise<unknown> {
    await this.get(tenantId, id);
    return prisma.ticket.update({ where: { id }, data: dto });
  }

  async transition(
    tenantId: string,
    actorUserId: string,
    id: string,
    dto: TransitionTicketDto,
  ): Promise<unknown> {
    const t = (await this.get(tenantId, id)) as { status: string };
    const allowed = TICKET_TRANSITIONS[t.status] ?? [];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(`Cannot transition ${t.status} → ${dto.status}`);
    }
    const updated = await prisma.ticket.update({
      where: { id },
      data: { status: dto.status },
    });
    await prisma.ticketEvent.create({
      data: {
        tenantId,
        ticketId: id,
        actorUserId,
        type: 'status_changed',
        fromStatus: t.status as 'new' | 'triaged' | 'in_progress' | 'pending_customer' | 'resolved' | 'closed' | 'reopened',
        toStatus: dto.status,
        noteMd: dto.noteMd,
      },
    });
    return updated;
  }

  /** Soft-delete a ticket by setting `deletedAt`. */
  async softDelete(tenantId: string, id: string): Promise<{ deleted: true; id: string }> {
    await this.get(tenantId, id); // 404 if missing
    await prisma.ticket.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return { deleted: true, id };
  }
}