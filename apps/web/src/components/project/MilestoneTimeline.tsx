'use client';

import { Timeline, Tag, Progress, Typography, Space } from 'antd';
import { CheckCircleOutlined, ClockCircleOutlined, MinusCircleOutlined } from '@ant-design/icons';
import type { Milestone, MilestoneStatus } from '@logicalis/shared-types';
import { formatDate } from '@/lib/format';

const STATUS_COLOR: Record<MilestoneStatus, string> = {
  pending: 'gray',
  in_progress: 'blue',
  blocked: 'red',
  completed: 'green',
  cancelled: 'gray',
};

const STATUS_LABEL: Record<MilestoneStatus, string> = {
  pending: '未开始',
  in_progress: '进行中',
  blocked: '阻塞',
  completed: '已完成',
  cancelled: '已取消',
};

interface MilestoneWithProgress extends Milestone {
  completionPercent?: number;
  requiredArtifactsCount?: number;
}

export function MilestoneTimeline({ milestones }: { milestones: MilestoneWithProgress[] }) {
  return (
    <Timeline
      items={milestones.map((m) => ({
        dot:
          m.status === 'completed' ? (
            <CheckCircleOutlined style={{ color: '#52C41A', fontSize: 18 }} />
          ) : m.status === 'blocked' ? (
            <MinusCircleOutlined style={{ color: '#F5222D', fontSize: 18 }} />
          ) : (
            <ClockCircleOutlined style={{ fontSize: 18 }} />
          ),
        color: STATUS_COLOR[m.status],
        children: (
          <Space direction="vertical" size={4} style={{ width: '100%' }}>
            <Space size="small" align="center">
              <Typography.Text strong>{m.name}</Typography.Text>
              {m.gate?.code && <Tag color="purple">{m.gate.code}</Tag>}
              <Tag color={STATUS_COLOR[m.status]}>{STATUS_LABEL[m.status]}</Tag>
            </Space>
            {m.description && (
              <Typography.Paragraph type="secondary" style={{ marginBottom: 4 }}>
                {m.description}
              </Typography.Paragraph>
            )}
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {m.requiredArtifactsCount ?? m.requiredArtifacts?.length ?? 0} 个必交文档 · 截止{' '}
              {formatDate(m.plannedDate)}
            </Typography.Text>
            <Progress
              percent={m.completionPercent ?? 0}
              size="small"
              status={m.status === 'completed' ? 'success' : 'active'}
            />
          </Space>
        ),
      }))}
    />
  );
}