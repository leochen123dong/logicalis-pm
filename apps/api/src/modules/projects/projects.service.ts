import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type {
  CreateProjectDto,
  ListProjectsQuery,
  ProjectStatus,
  TransitionStatusDto,
  UpdateProjectDto,
} from './dto/project.dto.js';
import type { PaginatedResult } from '../../common/dto/pagination.dto.js';

const ALLOWED_TRANSITIONS: Record<ProjectStatus, ProjectStatus[]> = {
  initiating: ['designing', 'cancelled'],
  designing: ['procuring', 'on_hold', 'cancelled'],
  procuring: ['implementing', 'on_hold', 'cancelled'],
  implementing: ['testing', 'on_hold', 'cancelled'],
  testing: ['accepted', 'implementing', 'on_hold'],
  accepted: [],
  on_hold: ['designing', 'implementing', 'cancelled'],
  cancelled: [],
};

@Injectable()
export class ProjectsService {
  async list(tenantId: string, query: ListProjectsQuery): Promise<PaginatedResult<unknown>> {
    const { status, customerId, pmUserId, page, pageSize } = query;
    const where = {
      tenantId,
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(customerId ? { customerId } : {}),
      ...(pmUserId ? { pmUserId } : {}),
    };
    const [data, total] = await prisma.$transaction([
      prisma.project.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { customer: true, phases: true },
      }),
      prisma.project.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async get(tenantId: string, id: string): Promise<unknown> {
    const p = await prisma.project.findFirst({
      where: { tenantId, id, deletedAt: null },
      include: {
        customer: true,
        phases: { orderBy: { order: 'asc' } },
        milestones: true,
        members: { include: { user: true } },
      },
    });
    if (!p) throw new NotFoundException(`Project ${id} not found`);
    return p;
  }

  async create(tenantId: string, dto: CreateProjectDto): Promise<unknown> {
    // Projects are normally created by the G1 handoff workflow.
    // Manual create is allowed for tenant_admin.
    return prisma.project.create({ data: { tenantId, ...dto } });
  }

  async update(tenantId: string, id: string, dto: UpdateProjectDto): Promise<unknown> {
    await this.get(tenantId, id);
    return prisma.project.update({ where: { id }, data: dto });
  }

  async transitionStatus(
    tenantId: string,
    id: string,
    dto: TransitionStatusDto,
  ): Promise<unknown> {
    const p = (await this.get(tenantId, id)) as { status: ProjectStatus; id: string };
    const allowed = ALLOWED_TRANSITIONS[p.status] ?? [];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(`Cannot transition ${p.status} → ${dto.status}`);
    }
    return prisma.project.update({ where: { id: p.id }, data: { status: dto.status } });
  }

  async softDelete(tenantId: string, id: string): Promise<{ deleted: true; id: string }> {
    await this.get(tenantId, id); // 404 if missing
    await prisma.project.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return { deleted: true, id };
  }
}