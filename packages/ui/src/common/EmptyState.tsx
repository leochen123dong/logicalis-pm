import * as React from 'react';
import { Empty } from 'antd';

export interface EmptyStateProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  image?: React.ReactNode;
  action?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * EmptyState — Reusable empty-list placeholder. Wraps AntD `Empty` but
 * standardizes the copy and adds a `size` variant for dense table rows.
 */
export function EmptyState({
  title = '暂无数据',
  description,
  image = Empty.PRESENTED_IMAGE_SIMPLE,
  action,
  size = 'md',
}: EmptyStateProps): React.ReactElement {
  return (
    <div
      style={{
        padding: size === 'sm' ? 16 : size === 'lg' ? 64 : 32,
        textAlign: 'center',
      }}
    >
      <Empty image={image} description={description ?? title}>
        {action}
      </Empty>
    </div>
  );
}