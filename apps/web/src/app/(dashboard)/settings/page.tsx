'use client';

import Link from 'next/link';
import { Card, Descriptions, Space, Typography, Button } from 'antd';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';

export default function SettingsPage() {
  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <PageBreadcrumb items={[{ label: '系统设置' }]} />
      <Typography.Title level={3} style={{ margin: 0 }}>
        系统设置
      </Typography.Title>

      <Card title="组织信息">
        <Descriptions column={1}>
          <Descriptions.Item label="组织名称">Logicalis 中国</Descriptions.Item>
          <Descriptions.Item label="组织 ID">org_xxx</Descriptions.Item>
          <Descriptions.Item label="默认时区">Asia/Shanghai</Descriptions.Item>
          <Descriptions.Item label="默认语言">zh-CN</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="通知通道">
        <Descriptions column={1}>
          <Descriptions.Item label="站内通知 (SSE)">已开启</Descriptions.Item>
          <Descriptions.Item label="飞书机器人">已配置</Descriptions.Item>
          <Descriptions.Item label="钉钉机器人">已配置</Descriptions.Item>
          <Descriptions.Item label="邮件 (Mailhog)">已配置</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="团队">
        <Link href="/settings/team">
          <Button type="primary">管理团队成员</Button>
        </Link>
      </Card>
    </Space>
  );
}