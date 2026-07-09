'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Typography } from 'antd';
import type { MenuProps } from 'antd';
import {
  AppstoreOutlined,
  ProjectOutlined,
  ToolOutlined,
  BarChartOutlined,
  SettingOutlined,
} from '@ant-design/icons';

type MenuItem = Required<MenuProps>['items'][number];

export function SideNav() {
  const pathname = usePathname();

  const items: MenuItem[] = useMemo(
    () => [
      {
        key: '/opportunities',
        icon: <AppstoreOutlined />,
        label: <Link href="/opportunities">商机管理</Link>,
      },
      {
        key: '/projects',
        icon: <ProjectOutlined />,
        label: <Link href="/projects">项目管理</Link>,
      },
      {
        key: '/tickets',
        icon: <ToolOutlined />,
        label: <Link href="/tickets">工单服务</Link>,
      },
      {
        key: '/analytics',
        icon: <BarChartOutlined />,
        label: <Link href="/analytics">数据分析</Link>,
      },
      {
        key: '/settings',
        icon: <SettingOutlined />,
        label: <Link href="/settings">系统设置</Link>,
      },
    ],
    [],
  );

  // Resolve the top-level key from the URL — e.g. /projects/abc → /projects.
  const selectedKey = useMemo(() => {
    const match = items.find((item) => item && pathname.startsWith(String(item.key)));
    return match ? String(match.key) : '/opportunities';
  }, [items, pathname]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div
        style={{
          padding: '20px 24px',
          borderBottom: '1px solid #E5E7EB',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 6,
            background: '#0050B3',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
          }}
        >
          L
        </div>
        <Typography.Text strong style={{ fontSize: 16 }}>
          Logicalis
        </Typography.Text>
      </div>
      <Menu
        mode="inline"
        selectedKeys={[selectedKey]}
        items={items}
        style={{ borderRight: 0, paddingTop: 8 }}
      />
    </div>
  );
}