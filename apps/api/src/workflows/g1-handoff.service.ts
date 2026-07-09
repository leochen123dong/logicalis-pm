/**
 * G1HandoffService — the first end-to-end workflow.
 *
 *   Opportunity (stage=won)
 *     → create Contract
 *     → pick a PM (first user with role 'pm' in tenant)
 *     → create Project (status=initiating)
 *     → seed 7 phases (L1..L7)
 *     → create G1 milestone with the 5 required artifacts
 *     → notify the PM (SSE + Feishu)
 *
 * Runs INSIDE `runWithTenant` so all Prisma writes get the RLS context.
 */

import { Injectable, Logger } from '@nestjs/common';
import { prisma, runWithTenant } from '@logicalis/db';
import { dispatch, projectAssignedTemplate } from '@logicalis/notifications';

@Injectable()
export class G1HandoffService {
  private readonly logger = new Logger(G1HandoffService.name);

  /**
   * Entry point — invoked from OpportunitiesService when an opportunity
   * transitions to stage=`won`.
   */
  async onOpportunityWon(opportunityId: string, tenantId: string): Promise<{
    contractId: string;
    projectId: string;
    projectCode: string;
  }> {
    return runWithTenant(tenantId, async () => {
      const opp = await prisma.opportunity.findUniqueOrThrow({
        where: { id: opportunityId },
        include: {
          customer: true,
          quotes: { where: { status: 'accepted' }, take: 1 },
        },
      });

      // 1. Contract
      const contract = await prisma.contract.create({
        data: {
          tenantId,
          customerId: opp.customerId,
          opportunityId: opp.id,
          code: `CON-${Date.now()}`,
          totalCents: opp.amountCents,
          currency: opp.currency,
          paymentTerms: {},
          slaTerms: {},
        },
      });

      // 2. Pick a PM (round-robin / first match — Phase 2 will improve)
      const pmRole = await prisma.role.findFirst({ where: { tenantId, code: 'pm' } });
      const pm = pmRole
        ? await prisma.userRole.findFirst({
            where: { roleId: pmRole.id },
            include: { user: true },
          })
        : null;

      // 3. Project
      const year = new Date().getFullYear();
      const projectCode = `PRJ-${year}-${String(
        Math.floor(Math.random() * 999) + 1,
      ).padStart(3, '0')}`;
      const project = await prisma.project.create({
        data: {
          tenantId,
          customerId: opp.customerId,
          contractId: contract.id,
          code: projectCode,
          name: opp.name,
          pmUserId: pm?.userId,
          status: 'initiating',
          health: 'on_track',
        },
      });

      // 4. 7 phases
      const phaseTemplate = [
        { templateCode: 'L1', name: '售前', order: 1 },
        { templateCode: 'L2', name: '售前-深化', order: 2 },
        { templateCode: 'L3', name: '项目立项', order: 3 },
        { templateCode: 'L4', name: '深化设计+采购', order: 4 },
        { templateCode: 'L5', name: '实施', order: 5 },
        { templateCode: 'L6', name: '验收交付', order: 6 },
        { templateCode: 'L7', name: '售后运维', order: 7 },
      ];
      await prisma.phase.createMany({
        data: phaseTemplate.map((p) => ({
          projectId: project.id,
          templateCode: p.templateCode,
          name: p.name,
          order: p.order,
          status: 'pending',
        })),
      });

      // 5. G1 milestone on phase L3
      const g1Phase = await prisma.phase.findFirstOrThrow({
        where: { projectId: project.id, templateCode: 'L3' },
      });
      await prisma.milestone.create({
        data: {
          tenantId,
          projectId: project.id,
          phaseId: g1Phase.id,
          name: 'G1 - 立项交接',
          gate: 'G1',
          status: 'pending',
          dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          requiredArtifacts: [
            { templateCode: 'HT-JL-01-1', name: '项目经理任命书', ownerRole: 'pm' },
            { templateCode: 'HT-JL-02-1', name: '项目人员联络单', ownerRole: 'pm' },
            { templateCode: 'HT-JL-03-1', name: '客户沟通纪要', ownerRole: 'pm' },
            { templateCode: 'CONTRACT', name: '合同', ownerRole: 'sales' },
            { templateCode: 'SOW', name: 'SOW', ownerRole: 'pm' },
          ] as object,
        },
      });

      this.logger.log(`G1 handoff complete for ${projectCode}`);

      // 6. Notify PM
      if (pm) {
        const tpl = projectAssignedTemplate({
          userName: pm.user.name,
          projectName: project.name,
          projectCode,
          pmName: pm.user.name,
        });
        await dispatch({
          tenantId,
          userId: pm.userId,
          eventType: 'PROJECT_ASSIGNED',
          title: tpl.title,
          body: tpl.body,
          channels: ['sse', 'feishu'],
        });
      }

      return {
        contractId: contract.id,
        projectId: project.id,
        projectCode,
      };
    });
  }
}