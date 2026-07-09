import * as React from 'react';
import dayjs from 'dayjs';
import { Tooltip } from 'antd';

export interface DateRangeProps {
  start?: Date | string | null;
  end?: Date | string | null;
  format?: string;
  showDuration?: boolean;
  placeholder?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * DateRange — Format a [start, end] pair for table rows / list views.
 * Shows the duration in days when `showDuration` is set.
 *
 * Nullish inputs render a muted placeholder so the row layout stays
 * stable even when the dates haven't been scheduled yet.
 */
export function DateRange({
  start,
  end,
  format = 'YYYY-MM-DD',
  showDuration = false,
  placeholder = '—',
  className,
  style,
}: DateRangeProps): React.ReactElement {
  const hasStart = !!start;
  const hasEnd = !!end;

  if (!hasStart && !hasEnd) {
    return (
      <span className={className} style={{ color: '#BFBFBF', ...style }}>
        {placeholder}
      </span>
    );
  }

  const s = start ? dayjs(start).format(format) : '?';
  const e = end ? dayjs(end).format(format) : '?';
  const text = `${s} → ${e}`;

  let duration: React.ReactNode = null;
  if (showDuration && hasStart && hasEnd) {
    const days = dayjs(end as Date | string).diff(dayjs(start as Date | string), 'day');
    duration = <span style={{ color: '#8C8C8C', marginLeft: 8 }}>({days} 天)</span>;
  }

  const isoTooltip = hasStart && hasEnd
    ? `${dayjs(start as Date | string).format('YYYY-MM-DD HH:mm')} — ${dayjs(end as Date | string).format('YYYY-MM-DD HH:mm')}`
    : undefined;

  const inner = (
    <span className={className} style={style}>
      {text}
      {duration}
    </span>
  );

  return isoTooltip ? <Tooltip title={isoTooltip}>{inner}</Tooltip> : inner;
}