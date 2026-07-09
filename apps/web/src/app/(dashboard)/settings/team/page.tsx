'use client';

import { useQuery } from '@tanstack/react-query';
import { Card, Space, Typography, Table, Tag, Skeleton, Avatar } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { User, UserRole } from '@logicalis/shared-types';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';
import { apiGet } from '@/lib/api-client';
import { formatDate } from '@/lib/format';

const ROLE_LABEL: Record<UserRole, string> = {
  sales: '销售',
  pre_sales: '售前',
  pm: '项目经理',
  solution_architect: '方案架构师',
  implementer: '实施工程师',
  after_sales: '售后工程师',
  customer: '客户',
  tenant_admin: '组织管理员',
  auditor: '审计',
};

const ROLE_COLOR: Record<UserRole, string> = {
  sales: 'blue',
  pre_sales: 'cyan',
  pm: 'geekblue',
  solution_architect: 'purple',
  implementer: 'green',
  after_sales: 'gold',
  customer: 'default',
  tenant_admin: 'magenta',
  auditor: 'default',
};

interface TeamRow {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  title?: string;
  department?: string;
  roles: UserRole[];
  isActive: boolean;
  lastLoginAt?: string;
}

export default function TeamSettingsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['team-members'],
    queryFn: async () => {
      const res = await apiGet<{ data: TeamRow[] }>('/api/users');
      return res.data;
    },
  });

  const columns: ColumnsType<TeamRow> = [
    {
      title: '成员',
      key: 'name',
      render: (_, row) => (
        <Space>
          <Avatar src={row.avatarUrl} size="small">
            {row.fullName.slice(0, 1)}
          </Avatar>
          <Space direction="vertical" size={0}>
            <Typography.Text strong>{row.fullName}</Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {row.email}
            </Typography.Text>
          </Space>
        </Space>
      ),
    },
    {
      title: '职位',
      dataIndex: 'title',
      key: 'title',
      width: 160,
      render: (v?: string) => v ?? '—',
    },
    {
      title: '部门',
      dataIndex: 'department',
      key: 'department',
      width: 140,
      render: (v?: string) => v ?? '—',
    },
    {
      title: '角色',
      dataIndex: 'roles',
      key: 'roles',
      render: (roles: UserRole[]) => (
        <Space size={4} wrap>
          {roles.map((r) => (
            <Tag key={r} color={ROLE_COLOR[r]}>
              {ROLE_LABEL[r]}
            </Tag>
          ))}
        </Space>
      ),
    },
    {
      title: '状态',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 100,
      render: (v: boolean) =>
        v ? <Tag color="green">活跃</Tag> : <Tag color="default">禁用</Tag>,
    },
    {
      title: '最后登录',
      dataIndex: 'lastLoginAt',
      key: 'lastLoginAt',
      width: 160,
      render: (v?: string) => (v ? formatDate(v) : '—'),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <PageBreadcrumb
        items={[
          { label: '系统设置', href: '/settings' },
          { label: '团队成员' },
        ]}
      />
      <Typography.Title level={3} style={{ margin: 0 }}>
        团队成员
      </Typography.Title>

      <Card>
        {isLoading ? (
          <Skeleton active />
        ) : (
          <Table<TeamRow>
            rowKey="id"
            columns={columns}
            dataSource={data ?? []}
            pagination={{ pageSize: 20, showSizeChanger: false }}
          />
        )}
      </Card>
    </Space>
  );
}

// Re-export for downstream usage without forcing another import.
export type { User };