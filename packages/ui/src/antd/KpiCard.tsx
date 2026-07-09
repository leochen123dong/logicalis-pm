import * as React from 'react';
import clsx from 'clsx';
import { ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import { colors } from '../theme/tokens.js';

export interface KpiCardProps {
  title: React.ReactNode;
  value: React.ReactNode;
  unit?: React.ReactNode;
  /** Period-over-period delta, e.g. "+12" or "-3.4%". The sign and trend decide the colour. */
  delta?: string;
  trend?: 'up' | 'down' | 'flat';
  /** Caption under the value (e.g. "较上月"). */
  caption?: React.ReactNode;
  icon?: React.ReactNode;
  /** Override the accent colour used for the icon background. */
  accent?: string;
  loading?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const TREND_COLOR: Record<NonNullable<KpiCardProps['trend']>, string> = {
  up: colors.brand.success,
  down: colors.brand.error,
  flat: colors.neutral[500],
};

/**
 * KpiCard — Dashboard KPI tile.
 *
 *   <KpiCard title="活跃项目" value={12} delta="+2" trend="up" icon={<ProjectOutlined />} />
 *
 * The card uses the brand blue as the icon background by default. Pass
 * `accent` to recolour (e.g. amber for at-risk counts).
 */
export function KpiCard({
  title,
  value,
  unit,
  delta,
  trend = 'flat',
  caption,
  icon,
  accent = colors.brand.primary,
  loading = false,
  className,
  style,
}: KpiCardProps): React.ReactElement {
  return (
    <div
      className={clsx('logicalis-kpi-card', className)}
      style={{
        background: colors.neutral[0],
        border: `1px solid ${colors.neutral[200]}`,
        borderRadius: 8,
        padding: 20,
        boxShadow: '0 1px 3px 0 rgba(0,0,0,0.04)',
        display: 'flex',
        gap: 16,
        alignItems: 'flex-start',
        ...style,
      }}
    >
      {icon && (
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 8,
            background: `${accent}14`,
            color: accent,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 24,
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ color: colors.neutral[600], fontSize: 14, marginBottom: 4 }}>{title}</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
          <span
            style={{
              fontSize: 28,
              fontWeight: 600,
              color: colors.neutral[900],
              fontVariantNumeric: 'tabular-nums',
              opacity: loading ? 0.4 : 1,
            }}
          >
            {value}
          </span>
          {unit && <span style={{ color: colors.neutral[500], fontSize: 14 }}>{unit}</span>}
        </div>
        {(delta || caption) && (
          <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
            {delta && (
              <span
                style={{
                  color: TREND_COLOR[trend],
                  fontWeight: 500,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 2,
                }}
              >
                {trend === 'up' && <ArrowUpOutlined />}
                {trend === 'down' && <ArrowDownOutlined />}
                {delta}
              </span>
            )}
            {caption && <span style={{ color: colors.neutral[500] }}>{caption}</span>}
          </div>
        )}
      </div>
    </div>
  );
}