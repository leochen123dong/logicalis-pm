'use client';

import { useState } from 'react';
import { Table, Tag, Space, Typography, Segmented, Input } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import type { TicketSeverity, TicketStatus } from '@logicalis/shared-types';
import { TICKET_SEVERITIES, TICKET_STATUSES } from '@logicalis/shared-types';
import { apiGet } from '@/lib/api-client';
import { LoadingState } from '@/components/common/LoadingState';
import { ErrorState } from '@/components/common/ErrorState';
import { formatRelative } from '@/lib/format';

const SEVERITY_COLOR: Record<TicketSeverity, string> = {
  P1: 'red',
  P2: 'orange',
  P3: 'blue',
  P4: 'default',
};

const SEVERITY_LABEL: Record<TicketSeverity, string> = {
  P1: 'P1 紧急',
  P2: 'P2 高',
  P3: 'P3 中',
  P4: 'P4 低',
};

const STATUS_LABEL: Record<TicketStatus, string> = {
  new: '新建',
  triaged: '已分诊',
  assigned: '已派单',
  in_progress: '处理中',
  waiting_customer: '等待客户',
  waiting_vendor: '等待厂商',
  resolved: '已解决',
  closed: '已关闭',
  cancelled: '已取消',
};

const STATUS_COLOR: Record<TicketStatus, string> = {
  new: 'blue',
  triaged: 'cyan',
  assigned: 'geekblue',
  in_progress: 'processing',
  waiting_customer: 'gold',
  waiting_vendor: 'gold',
  resolved: 'green',
  closed: 'default',
  cancelled: 'default',
};

interface TicketRow {
  id: string;
  code: string;
  title: string;
  customerName: string;
  severity: TicketSeverity;
  status: TicketStatus;
  assigneeName?: string;
  slaBreached: boolean;
  createdAt: string;
  updatedAt: string;
}

const FILTERS = ['全部', '我处理', 'SLA 风险', 'P1/P2'] as const;

export function TicketList() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('全部');
  const [q, setQ] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['tickets', filter, q],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filter === '我处理') params.set('assigneeIsMe', 'true');
      if (filter === 'SLA 风险') params.set('slaAtRisk', 'true');
      if (filter === 'P1/P2') params.set('severities', 'P1,P2');
      if (q) params.set('q', q);
      const path = `/api/tickets${params.size ? `?${params}` : ''}`;
      const res = await apiGet<{ data: TicketRow[] }>(path);
      return res.data;
    },
  });

  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  const columns: ColumnsType<TicketRow> = [
    {
      title: '工单',
      key: 'title',
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <Link href={`/tickets/${row.id}`}>
            <Typography.Text strong>{row.code}</Typography.Text>
          </Link>
          <Typography.Text>{row.title}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {row.customerName}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: '严重度',
      dataIndex: 'severity',
      key: 'severity',
      width: 100,
      render: (s: TicketSeverity) => <Tag color={SEVERITY_COLOR[s]}>{SEVERITY_LABEL[s]}</Tag>,
      filters: TICKET_SEVERITIES.map((s) => ({ text: SEVERITY_LABEL[s], value: s })),
      onFilter: (value, record) => record.severity === value,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (s: TicketStatus) => <Tag color={STATUS_COLOR[s]}>{STATUS_LABEL[s]}</Tag>,
      filters: TICKET_STATUSES.map((s) => ({ text: STATUS_LABEL[s], value: s })),
      onFilter: (value, record) => record.status === value,
    },
    {
      title: '处理人',
      dataIndex: 'assigneeName',
      key: 'assigneeName',
      width: 120,
      render: (v?: string) => v ?? <Typography.Text type="secondary">未分配</Typography.Text>,
    },
    {
      title: 'SLA',
      dataIndex: 'slaBreached',
      key: 'slaBreached',
      width: 80,
      render: (breached: boolean) =>
        breached ? <Tag color="red">已超时</Tag> : <Tag color="green">正常</Tag>,
    },
    {
      title: '创建',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 140,
      render: (v: string) => formatRelative(v),
    },
    {
      title: '最后更新',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      width: 140,
      render: (v: string) => formatRelative(v),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Space style={{ width: '100%', justifyContent: 'space-between' }}>
        <Segmented
          options={[...FILTERS]}
          value={filter}
          onChange={(v) => setFilter(v as (typeof FILTERS)[number])}
        />
        <Input.Search
          allowClear
          placeholder="搜索工单号 / 标题 / 客户"
          style={{ maxWidth: 320 }}
          onChange={(e) => setQ(e.target.value)}
        />
      </Space>

      <Table<TicketRow>
        rowKey="id"
        columns={columns}
        dataSource={data ?? []}
        pagination={{ pageSize: 20, showSizeChanger: false }}
      />
    </Space>
  );
}