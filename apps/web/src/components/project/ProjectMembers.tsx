'use client';

import { useState } from 'react';
import { Table, Avatar, Tag, Space, Button, Select, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { UserAddOutlined } from '@ant-design/icons';
import type { ProjectMemberRole } from '@logicalis/shared-types';

const ROLE_LABEL: Record<ProjectMemberRole, string> = {
  pm: '项目经理',
  solution_architect: '方案架构师',
  implementer: '实施工程师',
  qa: '质量保证',
  observer: '观察者',
};

const ROLE_COLOR: Record<ProjectMemberRole, string> = {
  pm: 'blue',
  solution_architect: 'purple',
  implementer: 'cyan',
  qa: 'gold',
  observer: 'default',
};

export interface ProjectMemberRow {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
  role: ProjectMemberRole;
  allocationPercent: number;
  joinedAt?: string;
}

interface ProjectMembersProps {
  members: ProjectMemberRow[];
  onAdd?: (userId: string, role: ProjectMemberRole) => void;
  onRoleChange?: (memberId: string, role: ProjectMemberRole) => void;
  readonly?: boolean;
}

export function ProjectMembers({ members, onAdd, onRoleChange, readonly }: ProjectMembersProps) {
  const [adding, setAdding] = useState(false);
  const [selectedUser, setSelectedUser] = useState<string | undefined>();
  const [selectedRole, setSelectedRole] = useState<ProjectMemberRole>('implementer');

  const columns: ColumnsType<ProjectMemberRow> = [
    {
      title: '成员',
      key: 'member',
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
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 180,
      render: (role: ProjectMemberRole, row) =>
        readonly ? (
          <Tag color={ROLE_COLOR[role]}>{ROLE_LABEL[role]}</Tag>
        ) : (
          <Select
            value={role}
            onChange={(v) => onRoleChange?.(row.id, v)}
            style={{ width: '100%' }}
            options={(Object.keys(ROLE_LABEL) as ProjectMemberRole[]).map((r) => ({
              value: r,
              label: ROLE_LABEL[r],
            }))}
          />
        ),
    },
    {
      title: '投入',
      dataIndex: 'allocationPercent',
      key: 'allocationPercent',
      width: 100,
      render: (v: number) => `${v}%`,
    },
    {
      title: '加入时间',
      dataIndex: 'joinedAt',
      key: 'joinedAt',
      width: 160,
      render: (v?: string) => (v ? new Date(v).toLocaleDateString('zh-CN') : '—'),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {!readonly && (
        <Space>
          {adding ? (
            <>
              <Select
                showSearch
                placeholder="选择用户"
                style={{ minWidth: 200 }}
                value={selectedUser}
                onChange={setSelectedUser}
                // The actual options come from a remote search; placeholder.
                options={[]}
              />
              <Select
                value={selectedRole}
                onChange={setSelectedRole}
                style={{ width: 160 }}
                options={(Object.keys(ROLE_LABEL) as ProjectMemberRole[]).map((r) => ({
                  value: r,
                  label: ROLE_LABEL[r],
                }))}
              />
              <Button
                type="primary"
                onClick={() => {
                  if (selectedUser) onAdd?.(selectedUser, selectedRole);
                  setAdding(false);
                  setSelectedUser(undefined);
                }}
              >
                添加
              </Button>
              <Button onClick={() => setAdding(false)}>取消</Button>
            </>
          ) : (
            <Button icon={<UserAddOutlined />} onClick={() => setAdding(true)}>
              添加成员
            </Button>
          )}
        </Space>
      )}
      <Table<ProjectMemberRow>
        rowKey="id"
        columns={columns}
        dataSource={members}
        pagination={false}
        size="middle"
      />
    </Space>
  );
}