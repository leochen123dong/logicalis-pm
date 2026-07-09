'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { Ticket, TicketSeverity, TicketStatus } from '@logicalis/shared-types';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { formatRelative } from '@/lib/format';

interface TicketCardProps {
  ticket: Ticket;
}

const SEVERITY_LABEL: Record<TicketSeverity, string> = {
  P1: 'P1 · 紧急',
  P2: 'P2 · 高',
  P3: 'P3 · 中',
  P4: 'P4 · 低',
};

const SEVERITY_VARIANT: Record<
  TicketSeverity,
  'default' | 'secondary' | 'destructive' | 'success' | 'warning'
> = {
  P1: 'destructive',
  P2: 'warning',
  P3: 'secondary',
  P4: 'default',
};

const STATUS_LABEL: Record<TicketStatus, string> = {
  new: '待受理',
  triaged: '已分诊',
  assigned: '已分配',
  in_progress: '处理中',
  waiting_customer: '等待您反馈',
  waiting_vendor: '等待厂商',
  resolved: '已解决',
  closed: '已关闭',
  cancelled: '已取消',
};

export function TicketCard({ ticket }: TicketCardProps) {
  return (
    <Link href={`/tickets/${ticket.id}`} className="block">
      <Card className="transition-shadow hover:shadow-md">
        <CardContent className="flex items-center gap-4 p-4">
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-2">
              <span className="font-mono text-xs text-muted-foreground">
                {ticket.code}
              </span>
              <Badge variant={SEVERITY_VARIANT[ticket.severity]}>
                {SEVERITY_LABEL[ticket.severity]}
              </Badge>
              <Badge variant="outline">
                {STATUS_LABEL[ticket.status]}
              </Badge>
            </div>
            <p className="truncate font-medium">{ticket.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              创建于 {formatRelative(ticket.createdAt)}
              {ticket.slaBreached && (
                <span className="ml-2 text-destructive">SLA 已超时</span>
              )}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </CardContent>
      </Card>
    </Link>
  );
}