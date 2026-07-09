import * as React from 'react';
import { Tag } from 'antd';
import { colors } from '../theme/tokens.js';

export type StatusKind = 'stage' | 'health' | 'severity' | 'document' | 'milestone' | 'ticket';

export interface StatusTagProps {
  value: string;
  kind?: StatusKind;
  label?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Look up a hex color for a given kind + value. Falls back to neutral
 * grey when the value isn't in the known palette (so unknown values
 * never crash the render).
 */
function lookupColor(kind: StatusKind | undefined, value: string): string {
  switch (kind) {
    case 'stage':
      return (colors.stage as Record<string, string>)[value] ?? colors.neutral[400];
    case 'health':
      return (colors.health as Record<string, string>)[value] ?? colors.neutral[400];
    case 'severity':
      return (colors.severity as Record<string, string>)[value] ?? colors.neutral[400];
    case 'document':
      return (colors.documentStatus as Record<string, string>)[value] ?? colors.neutral[400];
    case 'milestone':
    case 'ticket':
    default:
      return colors.neutral[400];
  }
}

/**
 * StatusTag — Color-coded status pill. The color is deterministic —
 * derived from the design tokens — so it matches across pages and apps.
 *
 * Usage:
 *   <StatusTag value="won" kind="stage" />
 *   <StatusTag value="at_risk" kind="health" />
 *   <StatusTag value="P1" kind="severity" />
 */
export function StatusTag({
  value,
  kind = 'stage',
  label,
  className,
  style,
}: StatusTagProps): React.ReactElement {
  const bg = lookupColor(kind, value);
  return (
    <Tag
      className={className}
      style={{
        backgroundColor: `${bg}1A`, // 10% alpha
        color: bg,
        borderColor: `${bg}40`, // 25% alpha
        fontWeight: 500,
        margin: 0,
        ...style,
      }}
    >
      {label ?? value}
    </Tag>
  );
}