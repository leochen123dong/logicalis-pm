'use client';

import Link from 'next/link';
import { Button, Space, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { ProjectList } from '@/components/project/ProjectList';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';

export default function ProjectsPage() {
  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <PageBreadcrumb items={[{ label: '项目管理' }]} />

      <Space style={{ width: '100%', justifyContent: 'space-between' }}>
        <div>
          <Typography.Title level={3} style={{ margin: 0 }}>
            项目
          </Typography.Title>
          <Typography.Text type="secondary">
            从商机到验收的全生命周期项目管理
          </Typography.Text>
        </div>
        <Link href="/projects/new">
          <Button type="primary" icon={<PlusOutlined />}>
            新建项目
          </Button>
        </Link>
      </Space>

      <ProjectList />
    </Space>
  );
}