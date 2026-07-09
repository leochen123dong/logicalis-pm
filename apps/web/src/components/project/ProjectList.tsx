'use client';

import { useState } from 'react';
import { Row, Col, Segmented, Empty, Space, Input } from 'antd';
import { useQuery } from '@tanstack/react-query';
import type { ProjectHealth, ProjectStatus } from '@logicalis/shared-types';
import { ProjectCard, type ProjectCardData } from './ProjectCard';
import { LoadingState } from '@/components/common/LoadingState';
import { ErrorState } from '@/components/common/ErrorState';
import { apiGet } from '@/lib/api-client';

const VIEW_OPTIONS = ['全部', '我负责', '关注中'] as const;

export function ProjectList() {
  const [view, setView] = useState<(typeof VIEW_OPTIONS)[number]>('全部');
  const [q, setQ] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['projects', view, q],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (view === '我负责') params.set('pmIsMe', 'true');
      if (view === '关注中') params.set('watching', 'true');
      if (q) params.set('q', q);
      const path = `/api/projects${params.size ? `?${params}` : ''}`;
      const res = await apiGet<{ data: ProjectCardData[] }>(path);
      return res.data;
    },
  });

  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Space style={{ width: '100%', justifyContent: 'space-between' }}>
        <Segmented
          options={[...VIEW_OPTIONS]}
          value={view}
          onChange={(v) => setView(v as (typeof VIEW_OPTIONS)[number])}
        />
        <Input.Search
          allowClear
          placeholder="搜索项目名称 / 编号"
          style={{ maxWidth: 320 }}
          onChange={(e) => setQ(e.target.value)}
        />
      </Space>

      {data && data.length > 0 ? (
        <Row gutter={[16, 16]}>
          {data.map((p) => (
            <Col key={p.id} xs={24} sm={12} lg={8} xl={6}>
              <ProjectCard project={p} />
            </Col>
          ))}
        </Row>
      ) : (
        <Empty description="暂无项目" />
      )}
    </Space>
  );
}

// Re-export types so consumers can build richer filter UIs later.
export type { ProjectCardData, ProjectHealth, ProjectStatus };