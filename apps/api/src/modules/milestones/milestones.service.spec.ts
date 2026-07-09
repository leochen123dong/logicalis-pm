/**
 * MilestonesService unit tests.
 *
 * The complete() method is the heart of the G1-G8 gate-closing logic:
 * a milestone can only be marked completed when every required artifact
 * has a corresponding Document with status='approved'.
 *
 * Run with: `pnpm --filter @logicalis/api test`
 */

import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import { MilestonesService } from './milestones.service.js';

jest.mock('@logicalis/db', () => ({
  prisma: {
    milestone: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    document: {
      findMany: jest.fn(),
    },
  },
  runWithTenant: (_id: string, fn: () => unknown) => fn(),
}));

describe('MilestonesService', () => {
  let service: MilestonesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MilestonesService],
    }).compile();
    service = module.get<MilestonesService>(MilestonesService);
    jest.clearAllMocks();
  });

  describe('get', () => {
    it('throws NotFoundException when milestone does not exist', async () => {
      (prisma.milestone.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.get('t1', 'm1')).rejects.toThrow(NotFoundException);
    });

    it('returns the milestone with relations when found', async () => {
      const milestone = { id: 'm1', tenantId: 't1', name: 'G1', phase: { id: 'p1' }, project: { id: 'proj1' } };
      (prisma.milestone.findFirst as jest.Mock).mockResolvedValue(milestone);
      const result = await service.get('t1', 'm1');
      expect(result).toEqual(milestone);
      expect(prisma.milestone.findFirst).toHaveBeenCalledWith({
        where: { tenantId: 't1', id: 'm1' },
        include: { phase: true, project: true },
      });
    });
  });

  describe('listByProject', () => {
    it('returns milestones ordered by dueDate', async () => {
      const milestones = [{ id: 'm1' }, { id: 'm2' }];
      (prisma.milestone.findMany as jest.Mock).mockResolvedValue(milestones);
      const result = await service.listByProject('t1', 'proj1');
      expect(result).toEqual(milestones);
      expect(prisma.milestone.findMany).toHaveBeenCalledWith({
        where: { tenantId: 't1', projectId: 'proj1' },
        orderBy: { dueDate: 'asc' },
        include: { phase: true },
      });
    });
  });

  describe('create', () => {
    it('passes tenantId and dto to prisma.create', async () => {
      const dto = { projectId: 'p1', phaseId: 'ph1', name: 'M', requiredArtifacts: [] };
      (prisma.milestone.create as jest.Mock).mockResolvedValue({ id: 'm1', ...dto });
      await service.create('t1', dto as never);
      expect(prisma.milestone.create).toHaveBeenCalledWith({ data: { tenantId: 't1', ...dto } });
    });
  });

  describe('update', () => {
    it('throws NotFoundException when the milestone is missing', async () => {
      (prisma.milestone.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.update('t1', 'm1', { name: 'x' } as never)).rejects.toThrow(NotFoundException);
      expect(prisma.milestone.update).not.toHaveBeenCalled();
    });

    it('updates when the milestone exists', async () => {
      (prisma.milestone.findFirst as jest.Mock).mockResolvedValue({ id: 'm1' });
      (prisma.milestone.update as jest.Mock).mockResolvedValue({ id: 'm1', name: 'x' });
      const result = await service.update('t1', 'm1', { name: 'x' } as never);
      expect(result).toEqual({ id: 'm1', name: 'x' });
    });
  });

  describe('complete', () => {
    it('throws when milestone already completed', async () => {
      (prisma.milestone.findFirst as jest.Mock).mockResolvedValue({
        id: 'm1',
        status: 'completed',
        requiredArtifacts: [],
      });
      await expect(service.complete('t1', 'm1', { note: 'foo' })).rejects.toThrow(BadRequestException);
      await expect(service.complete('t1', 'm1', { note: 'foo' })).rejects.toThrow(/already completed/);
    });

    it('throws when there are no documents at all (empty approvals)', async () => {
      (prisma.milestone.findFirst as jest.Mock).mockResolvedValue({
        id: 'm1',
        status: 'pending',
        requiredArtifacts: [{ templateCode: 'HT-JL-01-1' }],
      });
      (prisma.document.findMany as jest.Mock).mockResolvedValue([]);
      await expect(service.complete('t1', 'm1', {})).rejects.toThrow(BadRequestException);
      await expect(service.complete('t1', 'm1', {})).rejects.toThrow(/Missing approved artifacts/);
      expect(prisma.milestone.update).not.toHaveBeenCalled();
    });

    it('throws when some required artifacts are missing (partial approval)', async () => {
      (prisma.milestone.findFirst as jest.Mock).mockResolvedValue({
        id: 'm1',
        status: 'pending',
        requiredArtifacts: [
          { templateCode: 'HT-JL-01-1' },
          { templateCode: 'HT-JL-02-1' },
          { templateCode: 'HT-JL-03-1' },
        ],
      });
      (prisma.document.findMany as jest.Mock).mockResolvedValue([
        { templateCode: 'HT-JL-01-1' },
        // HT-JL-02-1 and HT-JL-03-1 are missing
      ]);
      await expect(service.complete('t1', 'm1', {})).rejects.toThrow(/HT-JL-02-1, HT-JL-03-1/);
      expect(prisma.milestone.update).not.toHaveBeenCalled();
    });

    it('succeeds when all required artifacts are approved', async () => {
      (prisma.milestone.findFirst as jest.Mock).mockResolvedValue({
        id: 'm1',
        status: 'pending',
        requiredArtifacts: [{ templateCode: 'HT-JL-01-1' }, { templateCode: 'HT-JL-02-1' }],
      });
      (prisma.document.findMany as jest.Mock).mockResolvedValue([
        { templateCode: 'HT-JL-01-1' },
        { templateCode: 'HT-JL-02-1' },
      ]);
      (prisma.milestone.update as jest.Mock).mockResolvedValue({ id: 'm1', status: 'completed' });
      const result = await service.complete('t1', 'm1', {});
      expect(result).toEqual({ id: 'm1', status: 'completed' });
      expect(prisma.milestone.update).toHaveBeenCalledWith({
        where: { id: 'm1' },
        data: expect.objectContaining({ status: 'completed', completedAt: expect.any(Date) }),
      });
    });

    it('sets completedAt to a Date close to now', async () => {
      const before = Date.now();
      (prisma.milestone.findFirst as jest.Mock).mockResolvedValue({
        id: 'm1',
        status: 'pending',
        requiredArtifacts: [],
      });
      (prisma.document.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.milestone.update as jest.Mock).mockResolvedValue({ id: 'm1' });
      await service.complete('t1', 'm1', {});
      const call = (prisma.milestone.update as jest.Mock).mock.calls[0][0];
      const completedAt: Date = call.data.completedAt;
      expect(completedAt).toBeInstanceOf(Date);
      expect(completedAt.getTime()).toBeGreaterThanOrEqual(before);
      expect(completedAt.getTime()).toBeLessThanOrEqual(Date.now() + 10);
    });

    it('only counts documents with status=approved for this milestone', async () => {
      (prisma.milestone.findFirst as jest.Mock).mockResolvedValue({
        id: 'm1',
        status: 'pending',
        requiredArtifacts: [{ templateCode: 'HT-JL-01-1' }],
      });
      (prisma.document.findMany as jest.Mock).mockResolvedValue([{ templateCode: 'HT-JL-01-1' }]);
      (prisma.milestone.update as jest.Mock).mockResolvedValue({ id: 'm1' });
      await service.complete('t1', 'm1', {});
      expect(prisma.document.findMany).toHaveBeenCalledWith({
        where: { tenantId: 't1', milestoneId: 'm1', status: 'approved' },
        select: { templateCode: true },
      });
    });

    it('succeeds when the milestone has no requiredArtifacts', async () => {
      (prisma.milestone.findFirst as jest.Mock).mockResolvedValue({
        id: 'm1',
        status: 'pending',
        requiredArtifacts: [],
      });
      (prisma.document.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.milestone.update as jest.Mock).mockResolvedValue({ id: 'm1', status: 'completed' });
      const result = await service.complete('t1', 'm1', {});
      expect(result).toEqual({ id: 'm1', status: 'completed' });
    });

    it('handles requiredArtifacts being undefined', async () => {
      (prisma.milestone.findFirst as jest.Mock).mockResolvedValue({
        id: 'm1',
        status: 'pending',
        // requiredArtifacts is undefined
      });
      (prisma.document.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.milestone.update as jest.Mock).mockResolvedValue({ id: 'm1', status: 'completed' });
      const result = await service.complete('t1', 'm1', {});
      expect(result).toEqual({ id: 'm1', status: 'completed' });
    });
  });
});