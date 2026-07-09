'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, Space, Skeleton, Result, Typography, Empty } from 'antd';
import type { Milestone } from '@logicalis/shared-types';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';
import { MilestoneTimeline } from '@/components/project/MilestoneTimeline';
import { GateChecklist } from '@/components/project/GateChecklist';
import { apiGet } from '@/lib/api-client';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function MilestonesPage({ params }: PageProps) {
  const { id } = use(params);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['project-milestones', id],
    queryFn: async () => {
      const res = await apiGet<{ data: Milestone[] }>(`/api/projects/${id}/milestones`);
      return res.data;
    },
  });

  const { data: project } = useQuery({
    queryKey: ['project', id],
    queryFn: async () => {
      const res = await apiGet<{ data: { id: string; code: string; name: string } }>(`/api/projects/${id}`);
      return res.data;
    },
  });

  if (isLoading) return <Skeleton active />;
  if (isError) return <Result status="error" title="加载失败" />;

  // Find the milestone that has a gate (assume at most one per project for MVP).
  const gatedMilestone = data?.find((m) => m.gate);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <PageBreadcrumb
        items={[
          { label: '项目管理', href: '/projects' },
          { label: project?.code ?? '…', href: `/projects/${id}` },
          { label: '里程碑' },
        ]}
      />
      <Typography.Title level={3} style={{ margin: 0 }}>
        里程碑计划
      </Typography.Title>

      {data && data.length > 0 ? (
        <Card>
          <MilestoneTimeline milestones={data} />
        </Card>
      ) : (
        <Card>
          <Empty description="暂无里程碑" />
        </Card>
      )}

      {gatedMilestone && (
        <Card title={`交接门 — ${gatedMilestone.gate?.code ?? 'Gate'}`}>
          <GateChecklist
            gateCode={gatedMilestone.gate?.code ?? 'G?'}
            artifacts={gatedMilestone.requiredArtifacts.map((a, i) => ({
              ...a,
              id: `${gatedMilestone.id}-${i}`,
              status: 'pending' as const,
            }))}
          />
        </Card>
      )}
    </Space>
  );
}