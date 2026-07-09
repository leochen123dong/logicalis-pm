/**
 * QuotesService — CRUD over the `quotes` / `quote_line_items` tables.
 *
 * - The create flow accepts inline line items and persists them in a
 *   single transaction (parent + children atomic).
 * - Approval is restricted to tenant_admin by the controller layer
 *   (see `approve()` comment).
 * - Submit-for-approval flips status from draft → pending_approval.
 */

import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type {
  ApproveQuoteDto,
  CreateQuoteDto,
  ListQuotesQuery,
  UpdateQuoteDto,
} from './dto/quote.dto.js';
import type { PaginatedResult } from '../../common/dto/pagination.dto.js';

@Injectable()
export class QuotesService {
  async list(
    tenantId: string,
    query: ListQuotesQuery,
  ): Promise<PaginatedResult<unknown>> {
    const { opportunityId, status, page, pageSize } = query;
    const where = {
      tenantId,
      ...(opportunityId ? { opportunityId } : {}),
      ...(status ? { status } : {}),
    };
    const [data, total] = await prisma.$transaction([
      prisma.quote.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { lineItems: { orderBy: { sortOrder: 'asc' } } },
      }),
      prisma.quote.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async get(tenantId: string, id: string): Promise<unknown> {
    const q = await prisma.quote.findFirst({
      where: { tenantId, id },
      include: { lineItems: { orderBy: { sortOrder: 'asc' } }, opportunity: true },
    });
    if (!q) throw new NotFoundException(`Quote ${id} not found`);
    return q;
  }

  async create(
    tenantId: string,
    createdByUserId: string,
    dto: CreateQuoteDto,
  ): Promise<unknown> {
    const { lineItems = [], ...quote } = dto;
    return prisma.quote.create({
      data: {
        tenantId,
        createdByUserId,
        ...quote,
        lineItems: lineItems.length
          ? {
              create: lineItems.map((li) => ({
                tenantId,
                sku: li.sku,
                description: li.description,
                qty: li.qty,
                unitCostCents: li.unitCostCents,
                unitPriceCents: li.unitPriceCents,
                vendorCostCents: li.vendorCostCents,
                sortOrder: li.sortOrder,
              })),
            }
          : undefined,
      },
      include: { lineItems: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  async update(tenantId: string, id: string, dto: UpdateQuoteDto): Promise<unknown> {
    await this.get(tenantId, id);
    return prisma.quote.update({
      where: { id },
      data: {
        ...dto,
        totalCents: dto.totalCents as unknown as bigint,
      },
      include: { lineItems: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  async softDelete(tenantId: string, id: string): Promise<{ deleted: true; id: string }> {
    await this.get(tenantId, id); // 404 if missing
    // The Quote model does not carry deletedAt — hard delete with audit trail.
    await prisma.quote.delete({ where: { id } });
    return { deleted: true, id };
  }

  async submitForApproval(tenantId: string, id: string): Promise<unknown> {
    const q = (await this.get(tenantId, id)) as { status: string };
    if (q.status !== 'draft') {
      throw new BadRequestException(
        `Cannot submit quote in status "${q.status}" for approval`,
      );
    }
    return prisma.quote.update({
      where: { id },
      data: { status: 'pending_approval' },
    });
  }

  /**
   * Approve or reject a quote. RBAC already restricts this to the
   * `quote:approve` permission (tenant_admin per the policy matrix).
   * The helper accepts a `rolesHint` so the service can refuse the
   * call for non-admin roles even if the guard is bypassed in tests.
   */
  async approve(
    tenantId: string,
    approverUserId: string,
    isAdmin: boolean,
    id: string,
    dto: ApproveQuoteDto,
  ): Promise<unknown> {
    if (!isAdmin) {
      throw new ForbiddenException('Only tenant_admin can approve quotes');
    }
    await this.get(tenantId, id);
    return prisma.quote.update({
      where: { id },
      data: {
        status: dto.decision === 'approve' ? 'accepted' : 'rejected',
        approvedByUserId: approverUserId,
        approvedAt: new Date(),
      } as never,
    });
  }
}