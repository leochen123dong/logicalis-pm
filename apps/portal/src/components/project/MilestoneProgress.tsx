'use client';

import { CheckCircle2, Circle, Clock, Lock } from 'lucide-react';
import type { Milestone, MilestoneStatus } from '@logicalis/shared-types';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

interface MilestoneProgressProps {
  milestones: Pick<
    Milestone,
    'id' | 'name' | 'plannedDate' | 'actualDate' | 'status' | 'gate'
  >[];
}

const STATUS_ICON: Record<MilestoneStatus, React.ReactNode> = {
  completed: <CheckCircle2 className="h-5 w-5 text-green-600" />,
  in_progress: <Clock className="h-5 w-5 text-primary" />,
  blocked: <Clock className="h-5 w-5 text-destructive" />,
  pending: <Circle className="h-5 w-5 text-muted-foreground" />,
  cancelled: <Lock className="h-5 w-5 text-muted-foreground" />,
};

const STATUS_LABEL: Record<MilestoneStatus, string> = {
  completed: '已完成',
  in_progress: '进行中',
  blocked: '受阻',
  pending: '待开始',
  cancelled: '已取消',
};

/**
 * Vertical timeline of milestones. Customers see a simple list — no
 * editing, no re-ordering.
 */
export function MilestoneProgress({ milestones }: MilestoneProgressProps) {
  if (milestones.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">暂无里程碑信息。</p>
    );
  }

  return (
    <ol className="space-y-4">
      {milestones.map((m, idx) => (
        <li key={m.id} className="flex gap-4">
          <div className="flex flex-col items-center">
            <div className="rounded-full bg-muted p-1.5">
              {STATUS_ICON[m.status]}
            </div>
            {idx < milestones.length - 1 && (
              <div className="mt-2 h-full w-px flex-1 bg-border" />
            )}
          </div>
          <div className="flex-1 pb-6">
            <div className="flex items-center gap-2">
              <p className="font-medium">{m.name}</p>
              {m.gate?.code && (
                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 text-[10px] font-medium',
                    m.gate.customerSigned
                      ? 'bg-green-100 text-green-800'
                      : 'bg-amber-100 text-amber-800',
                  )}
                >
                  {m.gate.code}
                  {m.gate.customerSigned ? ' · 已签字' : ' · 待签字'}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {STATUS_LABEL[m.status]}
              {m.actualDate
                ? ` · 完成于 ${formatDate(m.actualDate)}`
                : m.plannedDate
                  ? ` · 计划 ${formatDate(m.plannedDate)}`
                  : ''}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}