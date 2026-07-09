'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Card,
  Descriptions,
  Space,
  Tag,
  Typography,
  Skeleton,
  Result,
  Tabs,
  Segmented,
} from 'antd';
import type { Project, ProjectStatus, Milestone } from '@logicalis/shared-types';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';
import { HealthBadge } from '@/components/project/HealthBadge';
import { MilestoneTimeline } from '@/components/project/MilestoneTimeline';
import { formatCurrency, formatDate } from '@/lib/format';
import { apiGet } from '@/lib/api-client';

interface PageProps {
  params: Promise<{ id: string }>;
}

const STATUS_LABEL: Record<ProjectStatus, string> = {
  initiating: '立项',
  designing: '设计',
  procuring: '采购',
  implementing: '实施',
  testing: '测试',
  accepted: '验收',
  on_hold: '挂起',
  cancelled: '取消',
};

export default function ProjectOverviewPage({ params }: PageProps) {
  const { id } = use(params);
  const [tab, setTab] = useState<'overview' | 'milestones'>('overview');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['project', id],
    queryFn: async () => {
      const res = await apiGet<{ data: Project }>(`/api/projects/${id}`);
      return res.data;
    },
  });

  const { data: milestones } = useQuery({
    queryKey: ['project-milestones', id],
    queryFn: async () => {
      const res = await apiGet<{ data: Milestone[] }>(`/api/projects/${id}/milestones`);
      return res.data;
    },
    enabled: tab === 'milestones',
  });

  if (isLoading) return <Skeleton active />;
  if (isError || !data) return <Result status="404" title="项目不存在" />;

  const p = data;

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <PageBreadcrumb
        items={[
          { label: '项目管理', href: '/projects' },
          { label: p.code },
        ]}
      />

      <Space style={{ width: '100%', justifyContent: 'space-between' }}>
        <div>
          <Typography.Text type="secondary">{p.code}</Typography.Text>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {p.name}
          </Typography.Title>
        </div>
        <Space>
          <Tag color="blue">{STATUS_LABEL[p.status]}</Tag>
          <HealthBadge health={p.health} />
        </Space>
      </Space>

      <Segmented
        value={tab}
        onChange={(v) => setTab(v as typeof tab)}
        options={[
          { label: '概览', value: 'overview' },
          { label: '里程碑', value: 'milestones' },
        ]}
      />

      {tab === 'overview' && (
        <Card>
          <Descriptions column={2}>
            <Descriptions.Item label="客户">{p.customerId.slice(0, 8)}</Descriptions.Item>
            <Descriptions.Item label="项目经理">{p.pmUserId?.slice(0, 8) ?? '—'}</Descriptions.Item>
            <Descriptions.Item label="合同金额">
              {p.contractAmountCents != null ? formatCurrency(p.contractAmountCents, p.currency) : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="计划交付">
              {p.plannedEndDate ? formatDate(p.plannedEndDate) : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="实际开始">
              {p.actualStartDate ? formatDate(p.actualStartDate) : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="实际结束">
              {p.actualEndDate ? formatDate(p.actualEndDate) : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="健康度说明" span={2}>
              {p.healthNote ?? '—'}
            </Descriptions.Item>
            <Descriptions.Item label="描述" span={2}>
              {p.description ?? '—'}
            </Descriptions.Item>
          </Descriptions>

          <Tabs
            style={{ marginTop: 24 }}
            items={[
              {
                key: 'shortcuts',
                label: '快捷入口',
                children: (
                  <Space wrap>
                    <Link href={`/projects/${id}/milestones`}>里程碑</Link>
                    <Link href={`/projects/${id}/documents`}>文档</Link>
                    <Link href={`/projects/${id}/risks`}>风险与问题</Link>
                    <Link href={`/projects/${id}/members`}>团队成员</Link>
                  </Space>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === 'milestones' && (
        <Card>
          {milestones && milestones.length > 0 ? (
            <MilestoneTimeline milestones={milestones} />
          ) : (
            <Typography.Text type="secondary">暂无里程碑</Typography.Text>
          )}
        </Card>
      )}
    </Space>
  );
}