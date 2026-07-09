/**
 * AnalyticsService — KPI rollups for the dashboard.
 *
 * All numbers are computed from the live tables; no ETL / data-warehouse
 * dependency in Phase 0–1. Phase 3 may move heavy aggregations into
 * materialized views.
 */

import { Injectable } from '@nestjs/common';
import { prisma } from '@logicalis/db';

@Injectable()
export class AnalyticsService {
  async dashboard(tenantId: string): Promise<unknown> {
    const [opportunityByStage, projectByStatus, openTicketsBySeverity, milestonesAtRisk] =
      await Promise.all([
        prisma.opportunity.groupBy({
          by: ['stage'],
          where: { tenantId, deletedAt: null },
          _count: { _all: true },
          _sum: { amountCents: true },
        }),
        prisma.project.groupBy({
          by: ['status'],
          where: { tenantId, deletedAt: null },
          _count: { _all: true },
        }),
        prisma.ticket.groupBy({
          by: ['severity'],
          where: { tenantId, status: { in: ['new', 'triaged', 'in_progress'] } },
          _count: { _all: true },
        }),
        prisma.milestone.count({
          where: {
            tenantId,
            status: { in: ['pending', 'in_progress'] },
            dueDate: { lt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
          },
        }),
      ]);

    return {
      opportunities: { byStage: opportunityByStage },
      projects: { byStatus: projectByStatus },
      tickets: { openBySeverity: openTicketsBySeverity },
      milestones: { atRisk: milestonesAtRisk },
      generatedAt: new Date().toISOString(),
    };
  }

  async funnel(tenantId: string): Promise<unknown> {
    const stages = ['lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost'] as const;
    const counts = await prisma.opportunity.groupBy({
      by: ['stage'],
      where: { tenantId, deletedAt: null },
      _count: { _all: true },
    });
    const lookup = new Map(counts.map((c) => [c.stage, c._count._all]));
    return stages.map((s) => ({ stage: s, count: lookup.get(s) ?? 0 }));
  }
}