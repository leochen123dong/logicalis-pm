'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Space, Skeleton, Result } from 'antd';
import type { Ticket } from '@logicalis/shared-types';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';
import { TicketDetail } from '@/components/ticket/TicketDetail';
import { apiGet } from '@/lib/api-client';

interface PageProps {
  params: Promise<{ id: string }>;
}

interface TicketDetailResponse {
  ticket: Ticket;
  events: Array<{
    id: string;
    type: string;
    actorName?: string;
    description: string;
    createdAt: string;
  }>;
}

export default function TicketDetailPage({ params }: PageProps) {
  const { id } = use(params);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['ticket', id],
    queryFn: async () => {
      const res = await apiGet<{ data: TicketDetailResponse }>(`/api/tickets/${id}`);
      return res.data;
    },
  });

  if (isLoading) return <Skeleton active />;
  if (isError || !data) return <Result status="404" title="工单不存在" />;

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <PageBreadcrumb
        items={[
          { label: '工单服务', href: '/tickets' },
          { label: data.ticket.code },
        ]}
      />
      <TicketDetail ticket={data.ticket} events={data.events} />
    </Space>
  );
}