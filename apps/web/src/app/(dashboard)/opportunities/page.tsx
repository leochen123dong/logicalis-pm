'use client';

import Link from 'next/link';
import { Button, Space, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { PipelineBoard } from '@/components/opportunity/PipelineBoard';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';

export default function OpportunitiesPage() {
  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <PageBreadcrumb items={[{ label: '商机管理' }]} />

      <Space style={{ width: '100%', justifyContent: 'space-between' }}>
        <div>
          <Typography.Title level={3} style={{ margin: 0 }}>
            商机管道
          </Typography.Title>
          <Typography.Text type="secondary">
            售前漏斗 — 从线索到中标的 6 阶段全流程
          </Typography.Text>
        </div>
        <Link href="/opportunities/new">
          <Button type="primary" icon={<PlusOutlined />}>
            新建商机
          </Button>
        </Link>
      </Space>

      <PipelineBoard />
    </Space>
  );
}