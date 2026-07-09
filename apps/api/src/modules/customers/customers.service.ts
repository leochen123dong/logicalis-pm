/**
 * CustomersService — CRUD over the `customers` table.
 *
 * NOTE: every method assumes the caller has already wrapped it in
 * `runWithTenant(tenantId, …)`. Controllers are responsible for that.
 */

import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type {
  CreateCustomerDto,
  ListCustomersQuery,
  UpdateCustomerDto,
} from './dto/customer.dto.js';
import type { PaginatedResult } from '../../common/dto/pagination.dto.js';

@Injectable()
export class CustomersService {
  async list(
    tenantId: string,
    query: ListCustomersQuery,
  ): Promise<PaginatedResult<unknown>> {
    const { q, page, pageSize } = query;
    const where = {
      tenantId,
      deletedAt: null,
      ...(q ? { name: { contains: q, mode: 'insensitive' as const } } : {}),
    };
    const [data, total] = await prisma.$transaction([
      prisma.customer.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.customer.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async get(tenantId: string, id: string): Promise<unknown> {
    const c = await prisma.customer.findFirst({
      where: { tenantId, id, deletedAt: null },
    });
    if (!c) throw new NotFoundException(`Customer ${id} not found`);
    return c;
  }

  async create(tenantId: string, dto: CreateCustomerDto): Promise<unknown> {
    return prisma.customer.create({
      data: { tenantId, ...dto },
    });
  }

  async update(tenantId: string, id: string, dto: UpdateCustomerDto): Promise<unknown> {
    await this.get(tenantId, id); // 404 if missing
    return prisma.customer.update({
      where: { id },
      data: dto,
    });
  }

  async softDelete(tenantId: string, id: string): Promise<void> {
    await this.get(tenantId, id);
    await prisma.customer.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}