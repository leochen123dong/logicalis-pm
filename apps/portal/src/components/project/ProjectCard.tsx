'use client';

/**
 * Read-only project card. Customers see status, health colour, percent
 * complete, and the next upcoming milestone — no edit affordances.
 */

import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import type { ProjectHealth, ProjectStatus } from '@logicalis/shared-types';

interface ProjectCardProps {
  id: string;
  code: string;
  name: string;
  status: ProjectStatus;
  health: ProjectHealth;
  /** 0..100. Optional so a list API that omits progress still renders. */
  progressPercent?: number;
  nextMilestoneName?: string;
  nextMilestoneDate?: string;
}

const STATUS_LABEL: Record<ProjectStatus, string> = {
  initiating: '立项中',
  designing: '设计中',
  procuring: '采购中',
  implementing: '实施中',
  testing: '测试中',
  accepted: '已验收',
  on_hold: '暂停',
  cancelled: '已取消',
};

const HEALTH_VARIANT: Record<
  ProjectHealth,
  'default' | 'secondary' | 'destructive' | 'warning'
> = {
  on_track: 'default',
  at_risk: 'warning',
  off_track: 'destructive',
};

const HEALTH_LABEL: Record<ProjectHealth, string> = {
  on_track: '进展顺利',
  at_risk: '需要关注',
  off_track: '存在问题',
};

export function ProjectCard(p: ProjectCardProps) {
  const progress = typeof p.progressPercent === 'number' ? p.progressPercent : null;
  return (
    <Link href={`/projects/${p.id}`} className="block">
      <Card className="h-full transition-shadow hover:shadow-md">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="truncate">{p.name}</CardTitle>
              <CardDescription className="mt-1 font-mono text-xs">
                {p.code}
              </CardDescription>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Badge variant="outline">{STATUS_LABEL[p.status] ?? p.status}</Badge>
              <Badge variant={HEALTH_VARIANT[p.health]}>
                {HEALTH_LABEL[p.health] ?? p.health}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {progress !== null ? (
              <>
                <Progress
                  value={progress}
                  label={`项目进度 ${progress}%`}
                />
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>已完成 {progress}%</span>
                  {p.nextMilestoneName && (
                    <span className="flex items-center gap-1 truncate">
                      <CalendarDays className="h-3 w-3" />
                      <span className="truncate">
                        {p.nextMilestoneName}
                        {p.nextMilestoneDate ? ` · ${p.nextMilestoneDate}` : ''}
                      </span>
                    </span>
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                {p.nextMilestoneName
                  ? `下一个里程碑：${p.nextMilestoneName}${
                      p.nextMilestoneDate ? ` · ${p.nextMilestoneDate}` : ''
                    }`
                  : '点击查看项目详情'}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}