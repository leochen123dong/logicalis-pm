'use client';

import Link from 'next/link';
import { Card, Space, Tag, Typography } from 'antd';
import type { ProjectHealth, ProjectStatus } from '@logicalis/shared-types';
import { HealthBadge } from './HealthBadge';
import { formatCurrency, formatDate } from '@/lib/format';

const STATUS_LABEL: Record<ProjectStatus, string> = {
  initiating: '立项',
  designing: '设计',
  procuring: '采购',
  implementing: '实施',
  testing: '测试',
  accepted: '验收',
  on_hold: '挂起',
  cancelled: '取消',
};

export interface ProjectCardData {
  id: string;
  code: string;
  name: string;
  customerName: string;
  pmName: string;
  status: ProjectStatus;
  health: ProjectHealth;
  contractAmountCents?: number | null;
  plannedEndDate?: string | null;
}

export function ProjectCard({ project }: { project: ProjectCardData }) {
  return (
    <Link href={`/projects/${project.id}`} style={{ display: 'block' }}>
      <Card hoverable styles={{ body: { padding: 16 } }}>
        <Space direction="vertical" size={6} style={{ width: '100%' }}>
          <Space style={{ width: '100%', justifyContent: 'space-between' }}>
            <Typography.Text strong>{project.name}</Typography.Text>
            <HealthBadge health={project.health} />
          </Space>
          <Space size="small">
            <Tag>{STATUS_LABEL[project.status]}</Tag>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {project.code} · {project.customerName}
            </Typography.Text>
          </Space>
          <Typography.Text style={{ color: '#0050B3' }}>
            {project.contractAmountCents != null
              ? formatCurrency(project.contractAmountCents)
              : '—'}
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            PM: {project.pmName}
            {project.plannedEndDate ? ` · 计划交付 ${formatDate(project.plannedEndDate)}` : ''}
          </Typography.Text>
        </Space>
      </Card>
    </Link>
  );
}