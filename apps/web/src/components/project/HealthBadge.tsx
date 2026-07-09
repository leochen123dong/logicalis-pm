'use client';

import { Tag } from 'antd';
import type { ProjectHealth } from '@logicalis/shared-types';

const HEALTH_LABEL: Record<ProjectHealth, string> = {
  on_track: '正常',
  at_risk: '关注',
  off_track: '异常',
};

const HEALTH_COLOR: Record<ProjectHealth, string> = {
  on_track: 'green',
  at_risk: 'gold',
  off_track: 'red',
};

export function HealthBadge({ health }: { health: ProjectHealth }) {
  return <Tag color={HEALTH_COLOR[health]}>{HEALTH_LABEL[health]}</Tag>;
}