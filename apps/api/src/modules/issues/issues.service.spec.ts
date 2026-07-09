/**
 * IssuesService unit tests — basic CRUD coverage.
 */

import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import { IssuesService } from './issues.service.js';

jest.mock('@logicalis/db', () => ({
  prisma: {
    issue: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn(),
  },
  runWithTenant: (_id: string, fn: () => unknown) => fn(),
}));

describe('IssuesService', () => {
  let service: IssuesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [IssuesService],
    }).compile();
    service = module.get<IssuesService>(IssuesService);
    jest.clearAllMocks();
  });

  describe('get', () => {
    it('throws NotFoundException when the issue is missing', async () => {
      (prisma.issue.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.get('t1', 'i1')).rejects.toThrow(NotFoundException);
    });

    it('returns the issue when found', async () => {
      const issue = { id: 'i1', title: 't' };
      (prisma.issue.findFirst as jest.Mock).mockResolvedValue(issue);
      const result = await service.get('t1', 'i1');
      expect(result).toEqual(issue);
    });
  });

  describe('list', () => {
    it('returns paginated results filtered by tenantId and projectId', async () => {
      (prisma.issue.findMany as jest.Mock).mockResolvedValue([{ id: 'i1' }]);
      (prisma.issue.count as jest.Mock).mockResolvedValue(1);
      (prisma.$transaction as jest.Mock).mockResolvedValue([[{ id: 'i1' }], 1]);
      const result = await service.list('t1', 'proj1', 2, 50);
      expect(result).toEqual({ data: [{ id: 'i1' }], total: 1, page: 2, pageSize: 50 });
      expect(prisma.issue.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { tenantId: 't1', projectId: 'proj1' },
          orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
          skip: 50,
          take: 50,
        }),
      );
    });

    it('uses default pagination when not provided', async () => {
      (prisma.issue.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.issue.count as jest.Mock).mockResolvedValue(0);
      (prisma.$transaction as jest.Mock).mockResolvedValue([[], 0]);
      await service.list('t1', 'proj1');
      const call = (prisma.issue.findMany as jest.Mock).mock.calls[0][0];
      expect(call.skip).toBe(0);
      expect(call.take).toBe(20);
    });
  });

  describe('create', () => {
    it('connects the issue to the project and passes tenantId', async () => {
      (prisma.issue.create as jest.Mock).mockResolvedValue({ id: 'i1' });
      const dto = { projectId: 'proj1', title: 'Bug', severity: 'medium' as const, status: 'open' as const };
      await service.create('t1', dto as never);
      expect(prisma.issue.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tenantId: 't1',
          title: 'Bug',
          project: { connect: { id: 'proj1' } },
        }),
      });
    });
  });

  describe('update', () => {
    it('throws NotFoundException when the issue is missing', async () => {
      (prisma.issue.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.update('t1', 'i1', { title: 'x' } as never)).rejects.toThrow(NotFoundException);
      expect(prisma.issue.update).not.toHaveBeenCalled();
    });

    it('updates when the issue exists', async () => {
      (prisma.issue.findFirst as jest.Mock).mockResolvedValue({ id: 'i1' });
      (prisma.issue.update as jest.Mock).mockResolvedValue({ id: 'i1', title: 'x' });
      const result = await service.update('t1', 'i1', { title: 'x' } as never);
      expect(result).toEqual({ id: 'i1', title: 'x' });
    });
  });
});