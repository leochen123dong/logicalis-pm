import * as React from 'react';
import clsx from 'clsx';
import { colors } from '../theme/tokens.js';

export type HealthValue = 'on_track' | 'at_risk' | 'off_track';

export interface HealthIndicatorProps {
  value: HealthValue;
  label?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const LABEL_MAP: Record<HealthValue, string> = {
  on_track: '正常',
  at_risk: '有风险',
  off_track: '偏离',
};

const SIZE_MAP: Record<NonNullable<HealthIndicatorProps['size']>, number> = {
  sm: 8,
  md: 12,
  lg: 16,
};

/**
 * HealthIndicator — Traffic-light dot for project health.
 *
 * The colour mapping is identical to `StatusTag kind="health"` so the
 * indicator and its companion tag always agree.
 */
export function HealthIndicator({
  value,
  label = false,
  size = 'md',
  className,
}: HealthIndicatorProps): React.ReactElement {
  const px = SIZE_MAP[size];
  const color = colors.health[value];
  return (
    <span
      className={clsx('logicalis-health-indicator', className)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        verticalAlign: 'middle',
      }}
    >
      <span
        aria-label={LABEL_MAP[value]}
        title={LABEL_MAP[value]}
        style={{
          display: 'inline-block',
          width: px,
          height: px,
          borderRadius: '50%',
          background: color,
          boxShadow: `0 0 0 2px ${color}22`,
        }}
      />
      {label && (
        <span style={{ color: colors.neutral[700], fontSize: 14 }}>{LABEL_MAP[value]}</span>
      )}
    </span>
  );
}