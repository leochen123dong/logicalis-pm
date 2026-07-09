'use client';

import { Space, Typography } from 'antd';
import { TicketList } from '@/components/ticket/TicketList';
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb';

export default function TicketsPage() {
  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <PageBreadcrumb items={[{ label: '工单服务' }]} />
      <Typography.Title level={3} style={{ margin: 0 }}>
        售后工单
      </Typography.Title>
      <Typography.Text type="secondary">
        按 SLA、严重度、处理人实时跟踪工单流转
      </Typography.Text>
      <TicketList />
    </Space>
  );
}