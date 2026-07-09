'use client';

import { Mail, Phone } from 'lucide-react';
import type { ProjectMemberRole } from '@logicalis/shared-types';
import { Badge } from '@/components/ui/badge';

export interface TeamMember {
  id: string;
  fullName: string;
  title?: string;
  role: ProjectMemberRole | string;
  email?: string;
  phone?: string;
  isPrimary?: boolean;
}

interface TeamListProps {
  members: TeamMember[];
}

const ROLE_LABEL: Record<string, string> = {
  pm: '项目经理',
  solution_architect: '方案工程师',
  implementer: '实施工程师',
  qa: '测试工程师',
  observer: '观察员',
};

export function TeamList({ members }: TeamListProps) {
  if (members.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">项目团队信息暂未公开。</p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {members.map((m) => (
        <div
          key={m.id}
          className="flex items-start gap-3 rounded-lg border bg-card p-4"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {m.fullName.slice(-2)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="font-medium">{m.fullName}</p>
              {m.isPrimary && <Badge variant="success">主联系人</Badge>}
            </div>
            <p className="text-xs text-muted-foreground">
              {ROLE_LABEL[m.role] ?? m.title ?? m.role}
            </p>
            <div className="mt-2 space-y-1 text-xs text-muted-foreground">
              {m.email && (
                <div className="flex items-center gap-1.5">
                  <Mail className="h-3 w-3" />
                  <a href={`mailto:${m.email}`} className="hover:text-foreground">
                    {m.email}
                  </a>
                </div>
              )}
              {m.phone && (
                <div className="flex items-center gap-1.5">
                  <Phone className="h-3 w-3" />
                  <span>{m.phone}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}