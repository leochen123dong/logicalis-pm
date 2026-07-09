import * as React from 'react';
import clsx from 'clsx';

export interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: React.ReactNode;
  className?: string;
}

const SIZE_PX: Record<NonNullable<LoadingSpinnerProps['size']>, number> = {
  sm: 16,
  md: 24,
  lg: 32,
};

/**
 * LoadingSpinner — Pure-CSS spinner for the portal (no AntD dep).
 *
 *   <LoadingSpinner size="md" label="正在加载项目…" />
 */
export function LoadingSpinner({
  size = 'md',
  label,
  className,
}: LoadingSpinnerProps): React.ReactElement {
  const px = SIZE_PX[size];
  return (
    <div
      role="status"
      aria-label={typeof label === 'string' ? label : '加载中'}
      className={clsx('flex items-center gap-2 text-neutral-600', className)}
    >
      <span
        style={{
          display: 'inline-block',
          width: px,
          height: px,
          border: '2px solid currentColor',
          borderTopColor: 'transparent',
          borderRadius: '50%',
          animation: 'logicalis-spin 0.8s linear infinite',
        }}
      />
      {label && <span className="text-sm">{label}</span>}
      <style>{`@keyframes logicalis-spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}