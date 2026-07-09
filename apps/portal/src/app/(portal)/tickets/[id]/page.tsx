import { notFound } from 'next/navigation';
import Link from 'next/link';
import { headers } from 'next/headers';
import { auth } from '@clerk/nextjs/server';
import { ArrowLeft } from 'lucide-react';
import type {
  Ticket as TicketModel,
  TicketSeverity,
  TicketStatus,
} from '@logicalis/shared-types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { PageHeader } from '@/components/common/PageHeader';
import {
  TicketEventList,
  type TicketEvent,
} from '@/components/ticket/TicketEventList';
import { apiRequest, ApiError } from '@/lib/api-client';
import { formatDateLong } from '@/lib/format';

export const metadata = { title: '工单详情' };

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

const SEVERITY_LABEL: Record<TicketSeverity, string> = {
  P1: 'P1 · 紧急',
  P2: 'P2 · 高',
  P3: 'P3 · 中',
  P4: 'P4 · 低',
};

type Props = { params: Promise<{ id: string }> };

async function fetchTicket(id: string): Promise<TicketModel | null> {
  const session = await auth();
  const token = await session.getToken();
  const cookie = (await headers()).get('cookie');
  try {
    return await apiRequest<TicketModel>(`/portal/tickets/${id}`, {
      token,
      cookie,
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

async function fetchTicketEvents(id: string): Promise<TicketEvent[]> {
  const session = await auth();
  const token = await session.getToken();
  const cookie = (await headers()).get('cookie');
  try {
    return await apiRequest<TicketEvent[]>(
      `/portal/tickets/${id}/events`,
      { token, cookie },
    );
  } catch {
    return [];
  }
}

export default async function TicketDetailPage({ params }: Props) {
  const { id } = await params;
  const ticket = await fetchTicket(id);
  if (!ticket) notFound();
  const events = await fetchTicketEvents(id);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2 w-fit">
        <Link href="/tickets">
          <ArrowLeft className="h-4 w-4" />
          返回工单列表
        </Link>
      </Button>

      <PageHeader
        title={ticket.title}
        description={`编号 ${ticket.code} · 创建于 ${formatDateLong(ticket.createdAt)}`}
        actions={
          <>
            <Badge variant="outline">{STATUS_LABEL[ticket.status]}</Badge>
            <Badge
              variant={
                ticket.severity === 'P1'
                  ? 'destructive'
                  : ticket.severity === 'P2'
                    ? 'warning'
                    : 'secondary'
              }
            >
              {SEVERITY_LABEL[ticket.severity]}
            </Badge>
          </>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">问题描述</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap text-sm leading-relaxed">
            {ticket.description ?? '（未填写）'}
          </p>
          {ticket.slaBreached && (
            <p className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              该工单已超出 SLA 响应时长，我们将优先处理。
            </p>
          )}
        </CardContent>
      </Card>

      {ticket.resolution && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">解决方案</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">
              {ticket.resolution}
            </p>
          </CardContent>
        </Card>
      )}

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">处理记录</CardTitle>
        </CardHeader>
        <CardContent>
          <TicketEventList events={events} />
        </CardContent>
      </Card>
    </div>
  );
}