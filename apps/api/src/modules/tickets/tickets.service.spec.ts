/**
 * TicketsService unit tests.
 *
 * The state machine: each transition must follow TICKET_TRANSITIONS,
 * and every successful transition creates a TicketEvent row.
 */

import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import { TicketsService } from './tickets.service.js';

jest.mock('@logicalis/db', () => ({
  prisma: {
    ticket: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    ticketEvent: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  },
  runWithTenant: (_id: string, fn: () => unknown) => fn(),
}));

describe('TicketsService', () => {
  let service: TicketsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TicketsService],
    }).compile();
    service = module.get<TicketsService>(TicketsService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('generates a ticket code with the current year and a 4-digit suffix', async () => {
      (prisma.ticket.create as jest.Mock).mockResolvedValue({ id: 'tk1' });
      const dto = { customerId: 'c1', subject: 'Sub', descriptionMd: 'Desc', severity: 'P3' as const, source: 'portal' as const };
      await service.create('t1', 'u1', dto as never);

      expect(prisma.ticket.create).toHaveBeenCalledTimes(1);
      const call = (prisma.ticket.create as jest.Mock).mock.calls[0][0];
      expect(call.data.code).toMatch(/^T-\d{4}-\d{4}$/);
      expect(call.data.code.startsWith(`T-${new Date().getFullYear()}-`)).toBe(true);
      expect(call.data.tenantId).toBe('t1');
      expect(call.data.createdByUserId).toBe('u1');
      expect(call.data.status).toBe('new');
    });

    it('passes dto fields through to prisma.create', async () => {
      (prisma.ticket.create as jest.Mock).mockResolvedValue({ id: 'tk1' });
      const dto = { customerId: 'c1', subject: 'S', descriptionMd: 'D', severity: 'P1' as const, source: 'email' as const };
      await service.create('t1', 'u1', dto as never);
      const call = (prisma.ticket.create as jest.Mock).mock.calls[0][0];
      expect(call.data.severity).toBe('P1');
      expect(call.data.source).toBe('email');
      expect(call.data.customerId).toBe('c1');
    });
  });

  describe('get', () => {
    it('throws NotFoundException when the ticket is missing', async () => {
      (prisma.ticket.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.get('t1', 'tk1')).rejects.toThrow(NotFoundException);
    });

    it('returns the ticket with events and customer', async () => {
      const ticket = { id: 'tk1', events: [], customer: { id: 'c1' } };
      (prisma.ticket.findFirst as jest.Mock).mockResolvedValue(ticket);
      const result = await service.get('t1', 'tk1');
      expect(result).toEqual(ticket);
      expect(prisma.ticket.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { tenantId: 't1', id: 'tk1', deletedAt: null },
          include: expect.objectContaining({
            events: expect.objectContaining({ orderBy: { createdAt: 'asc' } }),
          }),
        }),
      );
    });
  });

  describe('update', () => {
    it('throws NotFoundException when ticket not found', async () => {
      (prisma.ticket.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.update('t1', 'tk1', { subject: 'new' } as never)).rejects.toThrow(NotFoundException);
      expect(prisma.ticket.update).not.toHaveBeenCalled();
    });

    it('updates when ticket exists', async () => {
      (prisma.ticket.findFirst as jest.Mock).mockResolvedValue({ id: 'tk1' });
      (prisma.ticket.update as jest.Mock).mockResolvedValue({ id: 'tk1', subject: 'new' });
      const result = await service.update('t1', 'tk1', { subject: 'new' } as never);
      expect(result).toEqual({ id: 'tk1', subject: 'new' });
    });
  });

  describe('transition (state machine)', () => {
    it('rejects new → resolved (must go through triaged/in_progress)', async () => {
      (prisma.ticket.findFirst as jest.Mock).mockResolvedValue({ id: 'tk1', status: 'new' });
      await expect(
        service.transition('t1', 'u1', 'tk1', { status: 'resolved' } as never),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.transition('t1', 'u1', 'tk1', { status: 'resolved' } as never),
      ).rejects.toThrow(/Cannot transition new → resolved/);
    });

    it('rejects new → in_progress (must go through triaged first)', async () => {
      (prisma.ticket.findFirst as jest.Mock).mockResolvedValue({ id: 'tk1', status: 'new' });
      await expect(
        service.transition('t1', 'u1', 'tk1', { status: 'in_progress' } as never),
      ).rejects.toThrow(/Cannot transition/);
    });

    it('rejects closed → resolved', async () => {
      (prisma.ticket.findFirst as jest.Mock).mockResolvedValue({ id: 'tk1', status: 'closed' });
      await expect(
        service.transition('t1', 'u1', 'tk1', { status: 'resolved' } as never),
      ).rejects.toThrow(/Cannot transition/);
    });

    it('allows new → triaged and records a TicketEvent', async () => {
      (prisma.ticket.findFirst as jest.Mock).mockResolvedValue({ id: 'tk1', status: 'new' });
      (prisma.ticket.update as jest.Mock).mockResolvedValue({ id: 'tk1', status: 'triaged' });
      (prisma.ticketEvent.create as jest.Mock).mockResolvedValue({ id: 'ev1' });
      const result = await service.transition('t1', 'u1', 'tk1', { status: 'triaged', noteMd: 'looking' } as never);
      expect(result).toEqual({ id: 'tk1', status: 'triaged' });
      expect(prisma.ticket.update).toHaveBeenCalledWith({
        where: { id: 'tk1' },
        data: { status: 'triaged' },
      });
      expect(prisma.ticketEvent.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tenantId: 't1',
          ticketId: 'tk1',
          actorUserId: 'u1',
          type: 'status_changed',
          fromStatus: 'new',
          toStatus: 'triaged',
          noteMd: 'looking',
        }),
      });
    });

    it('allows the full happy path: new → triaged → in_progress → resolved → closed', async () => {
      const transitions: Array<[string, string]> = [
        ['new', 'triaged'],
        ['triaged', 'in_progress'],
        ['in_progress', 'resolved'],
        ['resolved', 'closed'],
      ];
      for (const [from, to] of transitions) {
        jest.clearAllMocks();
        (prisma.ticket.findFirst as jest.Mock).mockResolvedValue({ id: 'tk1', status: from });
        (prisma.ticket.update as jest.Mock).mockResolvedValue({ id: 'tk1', status: to });
        (prisma.ticketEvent.create as jest.Mock).mockResolvedValue({ id: 'ev' });
        const result = await service.transition('t1', 'u1', 'tk1', { status: to } as never);
        expect(result).toEqual({ id: 'tk1', status: to });
        const eventCall = (prisma.ticketEvent.create as jest.Mock).mock.calls[0][0];
        expect(eventCall.data.fromStatus).toBe(from);
        expect(eventCall.data.toStatus).toBe(to);
      }
    });

    it('allows pending_customer ↔ in_progress', async () => {
      (prisma.ticket.findFirst as jest.Mock).mockResolvedValue({ id: 'tk1', status: 'in_progress' });
      (prisma.ticket.update as jest.Mock).mockResolvedValue({ id: 'tk1', status: 'pending_customer' });
      (prisma.ticketEvent.create as jest.Mock).mockResolvedValue({});
      await service.transition('t1', 'u1', 'tk1', { status: 'pending_customer' } as never);
      expect(prisma.ticket.update).toHaveBeenCalledWith({
        where: { id: 'tk1' },
        data: { status: 'pending_customer' },
      });

      jest.clearAllMocks();
      (prisma.ticket.findFirst as jest.Mock).mockResolvedValue({ id: 'tk1', status: 'pending_customer' });
      (prisma.ticket.update as jest.Mock).mockResolvedValue({ id: 'tk1', status: 'in_progress' });
      (prisma.ticketEvent.create as jest.Mock).mockResolvedValue({});
      await service.transition('t1', 'u1', 'tk1', { status: 'in_progress' } as never);
      expect(prisma.ticket.update).toHaveBeenCalledWith({
        where: { id: 'tk1' },
        data: { status: 'in_progress' },
      });
    });

    it('allows resolved → reopened', async () => {
      (prisma.ticket.findFirst as jest.Mock).mockResolvedValue({ id: 'tk1', status: 'resolved' });
      (prisma.ticket.update as jest.Mock).mockResolvedValue({ id: 'tk1', status: 'reopened' });
      (prisma.ticketEvent.create as jest.Mock).mockResolvedValue({});
      await service.transition('t1', 'u1', 'tk1', { status: 'reopened' } as never);
      expect(prisma.ticket.update).toHaveBeenCalledWith({
        where: { id: 'tk1' },
        data: { status: 'reopened' },
      });
    });
  });

  describe('list', () => {
    it('returns paginated results ordered by severity asc, createdAt desc', async () => {
      (prisma.ticket.findMany as jest.Mock).mockResolvedValue([{ id: 'tk1' }]);
      (prisma.ticket.count as jest.Mock).mockResolvedValue(1);
      (prisma.$transaction as jest.Mock).mockResolvedValue([[{ id: 'tk1' }], 1]);
      const result = await service.list('t1', 1, 20);
      expect(result).toEqual({ data: [{ id: 'tk1' }], total: 1, page: 1, pageSize: 20 });
      expect(prisma.ticket.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { tenantId: 't1', deletedAt: null },
          orderBy: [{ severity: 'asc' }, { createdAt: 'desc' }],
          skip: 0,
          take: 20,
        }),
      );
    });
  });});
