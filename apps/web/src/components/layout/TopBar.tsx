'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Layout, Input, Badge, Space, Typography } from 'antd';
import { BellOutlined, SearchOutlined } from '@ant-design/icons';
import { TenantSwitcher } from './TenantSwitcher';
import { UserMenu } from './UserMenu';
import { useNotificationStore } from '@/stores/notification-store';

const { Header } = Layout;

export function TopBar() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const unreadCount = useNotificationStore((s) => s.unreadCount);

  const onSearch = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    router.push(`/opportunities?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <Header
      style={{
        background: '#fff',
        padding: '0 24px',
        height: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <Space size="large" align="center">
        <TenantSwitcher />
      </Space>

      <Space size="middle" align="center">
        <Input
          allowClear
          placeholder="搜索商机 / 项目 / 客户"
          prefix={<SearchOutlined style={{ color: '#9CA3AF' }} />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onPressEnter={(e) => onSearch((e.target as unknown as HTMLInputElement).value)}
          style={{ width: 320 }}
        />
        <Badge count={unreadCount} size="small" offset={[-2, 4]}>
          <BellOutlined style={{ fontSize: 18, cursor: 'pointer' }} />
        </Badge>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          内部员工视图
        </Typography.Text>
        <UserMenu />
      </Space>
    </Header>
  );
}