'use client';

import { Timeline, Tag, Typography } from 'antd';
import { formatDateTime } from '@/lib/format';

interface TicketEvent {
  id: string;
  type: string;
  actorName?: string;
  description: string;
  createdAt: string;
}

const TYPE_LABEL: Record<string, { label: string; color: string }> = {
  created: { label: '创建', color: 'blue' },
  status_changed: { label: '状态变更', color: 'cyan' },
  assigned: { label: '派单', color: 'geekblue' },
  comment: { label: '备注', color: 'default' },
  resolution: { label: '解决方案', color: 'green' },
  sla_breach_warning: { label: 'SLA 预警', color: 'orange' },
  sla_breached: { label: 'SLA 超时', color: 'red' },
  csat_received: { label: '客户评价', color: 'purple' },
  closed: { label: '关闭', color: 'default' },
};

export function TicketEventTimeline({ events }: { events: TicketEvent[] }) {
  if (events.length === 0) {
    return <Typography.Text type="secondary">暂无处理记录</Typography.Text>;
  }
  return (
    <Timeline
      items={events.map((e) => {
        const meta = TYPE_LABEL[e.type] ?? { label: e.type, color: 'default' };
        return {
          color: meta.color,
          children: (
            <div>
              <Typography.Text strong>{meta.label}</Typography.Text>
              {e.actorName && (
                <Tag style={{ marginLeft: 8 }}>{e.actorName}</Tag>
              )}
              <div style={{ marginTop: 4 }}>{e.description}</div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {formatDateTime(e.createdAt)}
              </Typography.Text>
            </div>
          ),
        };
      })}
    />
  );
}