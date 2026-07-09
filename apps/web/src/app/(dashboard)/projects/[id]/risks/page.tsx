'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, Space, Skeleton, Typography, Table, Tag, Tabs } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type {
  Risk,
  RiskImpact,
  RiskProbability,
  RiskStatus,
  Issue,
} from '@logicalis/shared-types';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';
import { formatDate } from '@/lib/format';
import { apiGet } from '@/lib/api-client';

interface PageProps {
  params: Promise<{ id: string }>;
}

const RISK_STATUS_LABEL: Record<RiskStatus, string> = {
  identified: '已识别',
  analyzing: '分析中',
  mitigating: '应对中',
  accepted: '已接受',
  closed: '已关闭',
  realized: '已发生',
};

const IMPACT_COLOR: Record<RiskImpact, string> = {
  low: 'green',
  medium: 'blue',
  high: 'orange',
  critical: 'red',
};

const PROBABILITY_LABEL: Record<RiskProbability, string> = {
  rare: '极低',
  unlikely: '较低',
  possible: '中等',
  likely: '较高',
  almost_certain: '极高',
};

export default function RisksPage({ params }: PageProps) {
  const { id } = use(params);

  const { data: risks, isLoading: loadingR } = useQuery({
    queryKey: ['project-risks', id],
    queryFn: async () => {
      const res = await apiGet<{ data: Risk[] }>(`/api/projects/${id}/risks`);
      return res.data;
    },
  });

  const { data: issues, isLoading: loadingI } = useQuery({
    queryKey: ['project-issues', id],
    queryFn: async () => {
      const res = await apiGet<{ data: Issue[] }>(`/api/projects/${id}/issues`);
      return res.data;
    },
  });

  if (loadingR || loadingI) return <Skeleton active />;

  const riskColumns: ColumnsType<Risk> = [
    {
      title: '风险',
      key: 'title',
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>{row.title}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {row.category}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: '影响',
      dataIndex: 'impact',
      key: 'impact',
      width: 100,
      render: (v: RiskImpact) => <Tag color={IMPACT_COLOR[v]}>{v}</Tag>,
    },
    {
      title: '概率',
      dataIndex: 'probability',
      key: 'probability',
      width: 100,
      render: (v: RiskProbability) => PROBABILITY_LABEL[v],
    },
    { title: '分数', dataIndex: 'score', key: 'score', width: 80 },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (s: RiskStatus) => <Tag>{RISK_STATUS_LABEL[s]}</Tag>,
    },
    {
      title: '截止',
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 120,
      render: (v?: string) => (v ? formatDate(v) : '—'),
    },
  ];

  const issueColumns: ColumnsType<Issue> = [
    {
      title: '问题',
      key: 'title',
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>{row.title}</Typography.Text>
          {row.description && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {row.description}
            </Typography.Text>
          )}
        </Space>
      ),
    },
    {
      title: '严重度',
      dataIndex: 'severity',
      key: 'severity',
      width: 100,
      render: (v: RiskImpact) => <Tag color={IMPACT_COLOR[v]}>{v}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (s: RiskStatus) => <Tag>{RISK_STATUS_LABEL[s]}</Tag>,
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <PageBreadcrumb
        items={[
          { label: '项目管理', href: '/projects' },
          { label: '…', href: `/projects/${id}` },
          { label: '风险与问题' },
        ]}
      />
      <Typography.Title level={3} style={{ margin: 0 }}>
        风险与问题
      </Typography.Title>

      <Card>
        <Tabs
          items={[
            {
              key: 'risks',
              label: `风险 (${risks?.length ?? 0})`,
              children: (
                <Table<Risk>
                  rowKey="id"
                  columns={riskColumns}
                  dataSource={risks ?? []}
                  pagination={false}
                />
              ),
            },
            {
              key: 'issues',
              label: `问题 (${issues?.length ?? 0})`,
              children: (
                <Table<Issue>
                  rowKey="id"
                  columns={issueColumns}
                  dataSource={issues ?? []}
                  pagination={false}
                />
              ),
            },
          ]}
        />
      </Card>
    </Space>
  );
}