'use client';

import { MessageSquare, UserCheck, UserCog } from 'lucide-react';
import { formatRelative } from '@/lib/format';

export interface TicketEvent {
  id: string;
  type: 'comment' | 'status_change' | 'assignment';
  actorName: string;
  actorRole?: string;
  body?: string;
  fromStatus?: string;
  toStatus?: string;
  createdAt: string;
}

interface TicketEventListProps {
  events: TicketEvent[];
}

const ICON: Record<TicketEvent['type'], React.ReactNode> = {
  comment: <MessageSquare className="h-4 w-4 text-primary" />,
  status_change: <UserCheck className="h-4 w-4 text-muted-foreground" />,
  assignment: <UserCog className="h-4 w-4 text-muted-foreground" />,
};

export function TicketEventList({ events }: TicketEventListProps) {
  if (events.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">暂无任何处理记录。</p>
    );
  }

  return (
    <ol className="space-y-4">
      {events.map((ev) => (
        <li key={ev.id} className="flex gap-3">
          <div className="mt-0.5 rounded-full bg-muted p-1.5">
            {ICON[ev.type]}
          </div>
          <div className="flex-1 border-b pb-4 last:border-b-0">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">{ev.actorName}</span>
              {ev.actorRole && (
                <span className="text-xs text-muted-foreground">
                  ({ev.actorRole})
                </span>
              )}
              <span className="text-xs text-muted-foreground">
                · {formatRelative(ev.createdAt)}
              </span>
            </div>
            {ev.type === 'comment' && ev.body && (
              <p className="mt-2 whitespace-pre-wrap rounded-md bg-muted/50 p-3 text-sm">
                {ev.body}
              </p>
            )}
            {ev.type === 'status_change' && (
              <p className="mt-1 text-xs text-muted-foreground">
                状态：{ev.fromStatus} → {ev.toStatus}
              </p>
            )}
            {ev.type === 'assignment' && (
              <p className="mt-1 text-xs text-muted-foreground">
                分派给：{ev.body}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}