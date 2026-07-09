'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, Space, Skeleton, Typography } from 'antd';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';
import { ProjectMembers, type ProjectMemberRow } from '@/components/project/ProjectMembers';
import { apiGet } from '@/lib/api-client';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function MembersPage({ params }: PageProps) {
  const { id } = use(params);

  const { data, isLoading } = useQuery({
    queryKey: ['project-members', id],
    queryFn: async () => {
      const res = await apiGet<{ data: ProjectMemberRow[] }>(`/api/projects/${id}/members`);
      return res.data;
    },
  });

  if (isLoading) return <Skeleton active />;

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <PageBreadcrumb
        items={[
          { label: '项目管理', href: '/projects' },
          { label: '…', href: `/projects/${id}` },
          { label: '团队成员' },
        ]}
      />
      <Typography.Title level={3} style={{ margin: 0 }}>
        团队成员
      </Typography.Title>

      <Card>
        <ProjectMembers members={data ?? []} />
      </Card>
    </Space>
  );
}