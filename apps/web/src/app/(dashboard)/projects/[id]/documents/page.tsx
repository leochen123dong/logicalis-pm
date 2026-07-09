'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, Space, Skeleton, Result, Typography, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { Document, DocumentStatus } from '@logicalis/shared-types';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';
import { DocumentUploader } from '@/components/project/DocumentUploader';
import { formatDateTime } from '@/lib/format';
import { apiGet } from '@/lib/api-client';

interface PageProps {
  params: Promise<{ id: string }>;
}

const STATUS_LABEL: Record<DocumentStatus, string> = {
  draft: '草稿',
  pending_review: '待审批',
  approved: '已通过',
  rejected: '已驳回',
  archived: '已归档',
};

const STATUS_COLOR: Record<DocumentStatus, string> = {
  draft: 'default',
  pending_review: 'gold',
  approved: 'green',
  rejected: 'red',
  archived: 'default',
};

export default function DocumentsPage({ params }: PageProps) {
  const { id } = use(params);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['project-documents', id],
    queryFn: async () => {
      const res = await apiGet<{ data: Document[] }>(`/api/projects/${id}/documents`);
      return res.data;
    },
  });

  if (isLoading) return <Skeleton active />;
  if (isError) return <Result status="error" title="加载失败" />;

  const columns: ColumnsType<Document> = [
    {
      title: '文档',
      key: 'name',
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>{row.name}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            模板: {row.templateCode} · v{row.version}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (s: DocumentStatus) => <Tag color={STATUS_COLOR[s]}>{STATUS_LABEL[s]}</Tag>,
    },
    {
      title: '大小',
      dataIndex: 'sizeBytes',
      key: 'sizeBytes',
      width: 120,
      render: (v?: number) => (v != null ? `${(v / 1024).toFixed(1)} KB` : '—'),
    },
    {
      title: '上传时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (v: string) => formatDateTime(v),
    },
    {
      title: 'SHA-256',
      dataIndex: 'sha256',
      key: 'sha256',
      width: 160,
      render: (v?: string) =>
        v ? (
          <Typography.Text code style={{ fontSize: 12 }}>
            {v.slice(0, 10)}…
          </Typography.Text>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <PageBreadcrumb
        items={[
          { label: '项目管理', href: '/projects' },
          { label: '…', href: `/projects/${id}` },
          { label: '文档' },
        ]}
      />
      <Typography.Title level={3} style={{ margin: 0 }}>
        项目文档
      </Typography.Title>

      <Card title="上传新文档">
        <DocumentUploader projectId={id} />
      </Card>

      <Card title="文档列表">
        <Table<Document>
          rowKey="id"
          columns={columns}
          dataSource={data ?? []}
          pagination={{ pageSize: 20, showSizeChanger: false }}
        />
      </Card>
    </Space>
  );
}