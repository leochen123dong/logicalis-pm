import * as React from 'react';
import clsx from 'clsx';
import { colors } from '../theme/tokens.js';

export type BadgeKind = 'stage' | 'health' | 'severity' | 'document';

export interface StatusBadgeProps {
  value: string;
  kind?: BadgeKind;
  label?: React.ReactNode;
  className?: string;
}

function lookup(kind: BadgeKind | undefined, value: string): string {
  switch (kind) {
    case 'stage':
      return (colors.stage as Record<string, string>)[value] ?? colors.neutral[400];
    case 'health':
      return (colors.health as Record<string, string>)[value] ?? colors.neutral[400];
    case 'severity':
      return (colors.severity as Record<string, string>)[value] ?? colors.neutral[400];
    case 'document':
      return (colors.documentStatus as Record<string, string>)[value] ?? colors.neutral[400];
    default:
      return colors.neutral[400];
  }
}

/**
 * StatusBadge — shadcn-friendly counterpart to `StatusTag`. Uses
 * Tailwind classes so the portal can render without pulling AntD.
 */
export function StatusBadge({
  value,
  kind = 'stage',
  label,
  className,
}: StatusBadgeProps): React.ReactElement {
  const bg = lookup(kind, value);
  return (
    <span
      className={clsx(
        'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border',
        className
      )}
      style={{
        backgroundColor: `${bg}1A`,
        color: bg,
        borderColor: `${bg}40`,
      }}
    >
      {label ?? value}
    </span>
  );
}