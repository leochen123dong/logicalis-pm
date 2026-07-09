'use client';

import { Card, Descriptions, Space, Tag, Typography, Button, Select } from 'antd';
import type { Ticket, TicketSeverity, TicketStatus } from '@logicalis/shared-types';
import { TICKET_SEVERITIES, TICKET_STATUSES } from '@logicalis/shared-types';
import { formatDateTime } from '@/lib/format';
import { TicketEventTimeline } from './TicketEventTimeline';

const SEVERITY_LABEL: Record<TicketSeverity, string> = {
  P1: 'P1 紧急',
  P2: 'P2 高',
  P3: 'P3 中',
  P4: 'P4 低',
};

const STATUS_LABEL: Record<TicketStatus, string> = {
  new: '新建',
  triaged: '已分诊',
  assigned: '已派单',
  in_progress: '处理中',
  waiting_customer: '等待客户',
  waiting_vendor: '等待厂商',
  resolved: '已解决',
  closed: '已关闭',
  cancelled: '已取消',
};

const STATUS_COLOR: Record<TicketStatus, string> = {
  new: 'blue',
  triaged: 'cyan',
  assigned: 'geekblue',
  in_progress: 'processing',
  waiting_customer: 'gold',
  waiting_vendor: 'gold',
  resolved: 'green',
  closed: 'default',
  cancelled: 'default',
};

interface TicketDetailProps {
  ticket: Ticket;
  events: Array<{
    id: string;
    type: string;
    actorName?: string;
    description: string;
    createdAt: string;
  }>;
  onStatusChange?: (next: TicketStatus) => void;
  onAssigneeChange?: (userId: string) => void;
  assignableUsers?: Array<{ id: string; fullName: string }>;
  readonly?: boolean;
}

export function TicketDetail({
  ticket,
  events,
  onStatusChange,
  onAssigneeChange,
  assignableUsers = [],
  readonly,
}: TicketDetailProps) {
  return (
    <Space direction="vertical" size={24} style={{ width: '100%' }}>
      <Card>
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Space style={{ width: '100%', justifyContent: 'space-between' }} align="start">
            <Space direction="vertical" size={4}>
              <Typography.Text type="secondary">{ticket.code}</Typography.Text>
              <Typography.Title level={3} style={{ margin: 0 }}>
                {ticket.title}
              </Typography.Title>
            </Space>
            <Space>
              <Tag color={STATUS_COLOR[ticket.status]}>{STATUS_LABEL[ticket.status]}</Tag>
              <Tag color={ticket.severity === 'P1' ? 'red' : 'orange'}>{SEVERITY_LABEL[ticket.severity]}</Tag>
              {ticket.slaBreached && <Tag color="red">SLA 已超时</Tag>}
            </Space>
          </Space>

          {!readonly && (
            <Space>
              <Select
                value={ticket.status}
                style={{ width: 180 }}
                onChange={onStatusChange}
                options={TICKET_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))}
              />
              <Select
                value={ticket.assigneeUserId}
                placeholder="分配给"
                style={{ width: 180 }}
                onChange={onAssigneeChange}
                options={assignableUsers.map((u) => ({ value: u.id, label: u.fullName }))}
                allowClear
              />
              <Button type="primary">保存</Button>
            </Space>
          )}

          <Descriptions column={2} size="small">
            <Descriptions.Item label="客户">
              {ticket.customerId.slice(0, 8)}
            </Descriptions.Item>
            <Descriptions.Item label="来源">{ticket.source}</Descriptions.Item>
            <Descriptions.Item label="创建时间">{formatDateTime(ticket.createdAt)}</Descriptions.Item>
            <Descriptions.Item label="最后更新">{formatDateTime(ticket.updatedAt)}</Descriptions.Item>
            {ticket.firstResponseAt && (
              <Descriptions.Item label="首次响应">{formatDateTime(ticket.firstResponseAt)}</Descriptions.Item>
            )}
            {ticket.resolvedAt && (
              <Descriptions.Item label="解决时间">{formatDateTime(ticket.resolvedAt)}</Descriptions.Item>
            )}
            {ticket.closedAt && (
              <Descriptions.Item label="关闭时间">{formatDateTime(ticket.closedAt)}</Descriptions.Item>
            )}
            {ticket.csatScore && (
              <Descriptions.Item label="客户评分">⭐ {ticket.csatScore}/5</Descriptions.Item>
            )}
          </Descriptions>

          <div>
            <Typography.Text strong>问题描述</Typography.Text>
            <Typography.Paragraph style={{ marginTop: 8 }}>
              {ticket.description ?? '（无）'}
            </Typography.Paragraph>
          </div>

          {ticket.resolution && (
            <div>
              <Typography.Text strong>解决方案</Typography.Text>
              <Typography.Paragraph style={{ marginTop: 8 }}>
                {ticket.resolution}
              </Typography.Paragraph>
            </div>
          )}
        </Space>
      </Card>

      <Card title="处理时间线">
        <TicketEventTimeline events={events} />
      </Card>
    </Space>
  );
}

// Re-export so server pages can type their props precisely.
export type { Ticket };
export { TICKET_SEVERITIES };