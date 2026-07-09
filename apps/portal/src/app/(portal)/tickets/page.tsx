import Link from 'next/link';
import { headers } from 'next/headers';
import { auth } from '@clerk/nextjs/server';
import { Plus, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { TicketCard } from '@/components/ticket/TicketCard';
import { apiList, ApiError } from '@/lib/api-client';
import type { Ticket as TicketModel } from '@logicalis/shared-types';

export const metadata = { title: '我的工单' };

async function fetchTickets(): Promise<TicketModel[]> {
  const session = await auth();
  const token = await session.getToken();
  const cookie = (await headers()).get('cookie');
  try {
    const res = await apiList<TicketModel>('/portal/tickets', undefined, {
      token,
      cookie,
    });
    return res.items;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return [];
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.warn('[portal] failed to load tickets:', err);
    }
    return [];
  }
}

export default async function TicketsPage() {
  const tickets = await fetchTickets();
  const open = tickets.filter((t) => !['closed', 'cancelled'].includes(t.status));
  const closed = tickets.filter((t) =>
    ['closed', 'cancelled'].includes(t.status),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="我的工单"
        description="提交服务请求，跟踪处理进度。"
        actions={
          <Button asChild>
            <Link href="/tickets/new">
              <Plus className="h-4 w-4" />
              提交新工单
            </Link>
          </Button>
        }
      />

      {tickets.length === 0 ? (
        <EmptyState
          Icon={Ticket}
          title="暂无工单"
          description="当您遇到问题或需要支持时，可以在此提交工单，我们会第一时间响应。"
          action={
            <Button asChild>
              <Link href="/tickets/new">提交新工单</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 text-sm font-medium text-muted-foreground">
              进行中（{open.length}）
            </h2>
            <div className="space-y-3">
              {open.length === 0 ? (
                <p className="text-sm text-muted-foreground">没有进行中的工单。</p>
              ) : (
                open.map((t) => <TicketCard key={t.id} ticket={t} />)
              )}
            </div>
          </section>

          {closed.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-medium text-muted-foreground">
                历史（{closed.length}）
              </h2>
              <div className="space-y-3">
                {closed.map((t) => (
                  <TicketCard key={t.id} ticket={t} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}