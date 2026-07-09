/**
 * G1HandoffService unit tests — the first end-to-end workflow.
 *
 * Flow under test:
 *   Opportunity (stage=won)
 *     → create Contract
 *     → pick a PM (first user with role 'pm' in tenant) or null
 *     → create Project (status=initiating)
 *     → seed 7 phases (L1..L7)
 *     → create G1 milestone with the 5 required artifacts
 *     → notify the PM (SSE + Feishu) — dispatcher is mocked
 *
 * Returns { contractId, projectId, projectCode }.
 */

import { Test, TestingModule } from '@nestjs/testing';
import { prisma, runWithTenant } from '@logicalis/db';
import { G1HandoffService } from './g1-handoff.service.js';
import { dispatch, projectAssignedTemplate } from '@logicalis/notifications';

jest.mock('@logicalis/db', () => ({
  prisma: {
    opportunity: {
      findUniqueOrThrow: jest.fn(),
    },
    contract: {
      create: jest.fn(),
    },
    role: {
      findFirst: jest.fn(),
    },
    userRole: {
      findFirst: jest.fn(),
    },
    project: {
      create: jest.fn(),
    },
    phase: {
      createMany: jest.fn(),
      findFirstOrThrow: jest.fn(),
    },
    milestone: {
      create: jest.fn(),
    },
  },
  runWithTenant: jest.fn(async (_id: string, fn: () => unknown) => fn()),
}));

jest.mock('@logicalis/notifications', () => ({
  dispatch: jest.fn().mockResolvedValue([]),
  projectAssignedTemplate: jest.fn().mockReturnValue({ title: 'T', body: 'B' }),
}));

describe('G1HandoffService', () => {
  let service: G1HandoffService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [G1HandoffService],
    }).compile();
    service = module.get<G1HandoffService>(G1HandoffService);
    jest.clearAllMocks();
  });

  /**
   * Helper: stand up the typical mocks for a successful run, then
   * override any of them from the test body.
   */
  function setupMocks(overrides: {
    pmRole?: unknown;
    userRole?: unknown;
    contract?: { id: string };
    project?: { id: string; name: string };
    phaseL3?: { id: string };
  } = {}) {
    const opp = {
      id: 'opp1',
      customerId: 'cust1',
      name: 'Acme Migration',
      amountCents: 1_000_000,
      currency: 'CNY',
      customer: { id: 'cust1' },
      quotes: [],
    };
    (prisma.opportunity.findUniqueOrThrow as jest.Mock).mockResolvedValue(opp);

    const contract = overrides.contract ?? { id: 'contract1' };
    (prisma.contract.create as jest.Mock).mockResolvedValue(contract);

    (prisma.role.findFirst as jest.Mock).mockResolvedValue(
      overrides.pmRole === null ? null : (overrides.pmRole ?? { id: 'role-pm' }),
    );
    (prisma.userRole.findFirst as jest.Mock).mockResolvedValue(
      overrides.userRole === null ? null : (overrides.userRole ?? null),
    );

    const project = overrides.project ?? { id: 'proj1', name: 'Acme Migration' };
    (prisma.project.create as jest.Mock).mockResolvedValue(project);

    (prisma.phase.createMany as jest.Mock).mockResolvedValue({ count: 7 });

    const phaseL3 = overrides.phaseL3 ?? { id: 'phase-l3' };
    (prisma.phase.findFirstOrThrow as jest.Mock).mockResolvedValue(phaseL3);

    (prisma.milestone.create as jest.Mock).mockResolvedValue({ id: 'ms-g1' });

    return { opp, contract, project, phaseL3 };
  }

  describe('onOpportunityWon — happy path with PM', () => {
    it('creates Contract from opportunity data (amountCents, currency)', async () => {
      const { opp } = setupMocks({
        userRole: { userId: 'u-pm', user: { id: 'u-pm', name: 'Alice' } },
      });
      const result = await service.onOpportunityWon('opp1', 't1');
      expect(prisma.contract.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tenantId: 't1',
          customerId: opp.customerId,
          opportunityId: opp.id,
          totalCents: opp.amountCents,
          currency: opp.currency,
          code: expect.stringMatching(/^CON-\d+$/),
        }),
      });
      expect(result.contractId).toBe('contract1');
    });

    it('creates Project with status=initiating and health=on_track', async () => {
      setupMocks({
        userRole: { userId: 'u-pm', user: { id: 'u-pm', name: 'Alice' } },
      });
      await service.onOpportunityWon('opp1', 't1');
      expect(prisma.project.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tenantId: 't1',
          customerId: 'cust1',
          contractId: 'contract1',
          name: 'Acme Migration',
          pmUserId: 'u-pm',
          status: 'initiating',
          health: 'on_track',
          code: expect.stringMatching(/^PRJ-\d{4}-\d{3}$/),
        }),
      });
    });

    it('seeds exactly 7 phases (L1..L7) with status=pending', async () => {
      setupMocks({
        userRole: { userId: 'u-pm', user: { id: 'u-pm', name: 'Alice' } },
      });
      await service.onOpportunityWon('opp1', 't1');
      expect(prisma.phase.createMany).toHaveBeenCalledTimes(1);
      const data = (prisma.phase.createMany as jest.Mock).mock.calls[0][0].data;
      expect(data).toHaveLength(7);
      const codes = data.map((p: { templateCode: string }) => p.templateCode).sort();
      expect(codes).toEqual(['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7']);
      for (const phase of data) {
        expect(phase.status).toBe('pending');
        expect(phase.projectId).toBe('proj1');
      }
    });

    it('creates G1 milestone on L3 phase with 5 required artifacts', async () => {
      setupMocks({
        userRole: { userId: 'u-pm', user: { id: 'u-pm', name: 'Alice' } },
      });
      await service.onOpportunityWon('opp1', 't1');
      expect(prisma.phase.findFirstOrThrow).toHaveBeenCalledWith({
        where: { projectId: 'proj1', templateCode: 'L3' },
      });
      expect(prisma.milestone.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tenantId: 't1',
          projectId: 'proj1',
          phaseId: 'phase-l3',
          name: 'G1 - 立项交接',
          gate: 'G1',
          status: 'pending',
          dueDate: expect.any(Date),
          requiredArtifacts: expect.arrayContaining([
            expect.objectContaining({ templateCode: 'HT-JL-01-1' }),
            expect.objectContaining({ templateCode: 'HT-JL-02-1' }),
            expect.objectContaining({ templateCode: 'HT-JL-03-1' }),
            expect.objectContaining({ templateCode: 'CONTRACT' }),
            expect.objectContaining({ templateCode: 'SOW' }),
          ]),
        }),
      });
      const artifacts = (prisma.milestone.create as jest.Mock).mock.calls[0][0].data.requiredArtifacts;
      expect(artifacts).toHaveLength(5);
    });

    it('returns { contractId, projectId, projectCode }', async () => {
      setupMocks({
        userRole: { userId: 'u-pm', user: { id: 'u-pm', name: 'Alice' } },
      });
      const result = await service.onOpportunityWon('opp1', 't1');
      expect(result).toEqual({
        contractId: 'contract1',
        projectId: 'proj1',
        projectCode: expect.stringMatching(/^PRJ-\d{4}-\d{3}$/),
      });
    });

    it('runs the workflow inside runWithTenant so RLS context is bound', async () => {
      setupMocks({
        userRole: { userId: 'u-pm', user: { id: 'u-pm', name: 'Alice' } },
      });
      await service.onOpportunityWon('opp1', 't1');
      expect(runWithTenant).toHaveBeenCalledWith('t1', expect.any(Function));
    });

    it('dispatches a notification to the PM when one is found', async () => {
      setupMocks({
        userRole: { userId: 'u-pm', user: { id: 'u-pm', name: 'Alice' } },
      });
      await service.onOpportunityWon('opp1', 't1');
      expect(projectAssignedTemplate).toHaveBeenCalledWith({
        userName: 'Alice',
        projectName: 'Acme Migration',
        projectCode: expect.stringMatching(/^PRJ-\d{4}-\d{3}$/),
        pmName: 'Alice',
      });
      expect(dispatch).toHaveBeenCalledWith({
        tenantId: 't1',
        userId: 'u-pm',
        eventType: 'PROJECT_ASSIGNED',
        title: 'T',
        body: 'B',
        channels: ['sse', 'feishu'],
      });
    });
  });

  describe('onOpportunityWon — no PM', () => {
    it('creates the project with pmUserId=undefined when no pm role exists', async () => {
      setupMocks({ pmRole: null, userRole: null });
      await service.onOpportunityWon('opp1', 't1');
      expect(prisma.project.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ pmUserId: undefined }),
      });
    });

    it('creates the project with pmUserId=undefined when pm role exists but no user is bound', async () => {
      setupMocks({ userRole: null });
      await service.onOpportunityWon('opp1', 't1');
      expect(prisma.project.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ pmUserId: undefined }),
      });
    });

    it('does NOT dispatch a notification when no PM is found', async () => {
      setupMocks({ pmRole: null, userRole: null });
      await service.onOpportunityWon('opp1', 't1');
      expect(dispatch).not.toHaveBeenCalled();
    });

    it('still creates the G1 milestone even when there is no PM', async () => {
      setupMocks({ pmRole: null, userRole: null });
      await service.onOpportunityWon('opp1', 't1');
      expect(prisma.milestone.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('onOpportunityWon — dispatcher failure', () => {
    it('propagates notification errors (current implementation does not swallow)', async () => {
      setupMocks({
        userRole: { userId: 'u-pm', user: { id: 'u-pm', name: 'Alice' } },
      });
      (dispatch as jest.Mock).mockRejectedValueOnce(new Error('feishu down'));
      await expect(service.onOpportunityWon('opp1', 't1')).rejects.toThrow('feishu down');
    });
  });

  describe('onOpportunityWon — order of operations', () => {
    it('looks up the opportunity first, before any writes', async () => {
      setupMocks({ pmRole: null, userRole: null });
      await service.onOpportunityWon('opp1', 't1');
      const oppCallOrder = (prisma.opportunity.findUniqueOrThrow as jest.Mock).mock.invocationCallOrder[0];
      const contractCallOrder = (prisma.contract.create as jest.Mock).mock.invocationCallOrder[0];
      expect(oppCallOrder).toBeLessThan(contractCallOrder);
    });

    it('creates the contract before the project', async () => {
      setupMocks({ pmRole: null, userRole: null });
      await service.onOpportunityWon('opp1', 't1');
      const contractOrder = (prisma.contract.create as jest.Mock).mock.invocationCallOrder[0];
      const projectOrder = (prisma.project.create as jest.Mock).mock.invocationCallOrder[0];
      expect(contractOrder).toBeLessThan(projectOrder);
    });

    it('seeds phases before creating the G1 milestone', async () => {
      setupMocks({ pmRole: null, userRole: null });
      await service.onOpportunityWon('opp1', 't1');
      const phasesOrder = (prisma.phase.createMany as jest.Mock).mock.invocationCallOrder[0];
      const milestoneOrder = (prisma.milestone.create as jest.Mock).mock.invocationCallOrder[0];
      expect(phasesOrder).toBeLessThan(milestoneOrder);
    });
  });
});