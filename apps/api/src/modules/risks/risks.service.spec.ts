/**
 * RisksService unit tests — basic CRUD coverage.
 */

import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import { RisksService } from './risks.service.js';

jest.mock('@logicalis/db', () => ({
  prisma: {
    risk: {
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

describe('RisksService', () => {
  let service: RisksService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RisksService],
    }).compile();
    service = module.get<RisksService>(RisksService);
    jest.clearAllMocks();
  });

  describe('get', () => {
    it('throws NotFoundException when the risk is missing', async () => {
      (prisma.risk.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.get('t1', 'r1')).rejects.toThrow(NotFoundException);
    });

    it('returns the risk when found', async () => {
      const risk = { id: 'r1', title: 't' };
      (prisma.risk.findFirst as jest.Mock).mockResolvedValue(risk);
      const result = await service.get('t1', 'r1');
      expect(result).toEqual(risk);
    });
  });

  describe('list', () => {
    it('returns paginated results filtered by tenantId and projectId', async () => {
      (prisma.risk.findMany as jest.Mock).mockResolvedValue([{ id: 'r1' }]);
      (prisma.risk.count as jest.Mock).mockResolvedValue(1);
      (prisma.$transaction as jest.Mock).mockResolvedValue([[{ id: 'r1' }], 1]);
      const result = await service.list('t1', 'proj1', 1, 20);
      expect(result).toEqual({ data: [{ id: 'r1' }], total: 1, page: 1, pageSize: 20 });
      expect(prisma.risk.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { tenantId: 't1', projectId: 'proj1' },
          orderBy: [{ impact: 'desc' }, { createdAt: 'desc' }],
          skip: 0,
          take: 20,
        }),
      );
    });
  });

  describe('create', () => {
    it('passes tenantId and dto to prisma.create', async () => {
      (prisma.risk.create as jest.Mock).mockResolvedValue({ id: 'r1' });
      const dto = { projectId: 'p1', title: 'R', severity: 'medium' as const, likelihood: 3, impact: 4, status: 'open' as const };
      await service.create('t1', dto as never);
      expect(prisma.risk.create).toHaveBeenCalledWith({
        data: { tenantId: 't1', ...dto },
      });
    });
  });

  describe('update', () => {
    it('throws NotFoundException when the risk is missing', async () => {
      (prisma.risk.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.update('t1', 'r1', { title: 'x' } as never)).rejects.toThrow(NotFoundException);
      expect(prisma.risk.update).not.toHaveBeenCalled();
    });

    it('updates when the risk exists', async () => {
      (prisma.risk.findFirst as jest.Mock).mockResolvedValue({ id: 'r1' });
      (prisma.risk.update as jest.Mock).mockResolvedValue({ id: 'r1', title: 'x' });
      const result = await service.update('t1', 'r1', { title: 'x' } as never);
      expect(result).toEqual({ id: 'r1', title: 'x' });
    });
  });
});