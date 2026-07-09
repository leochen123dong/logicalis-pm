'use client';

import { Spin, Typography } from 'antd';

export function LoadingState({ tip = '加载中…' }: { tip?: string }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '64px 0',
        gap: 12,
      }}
    >
      <Spin size="large" />
      <Typography.Text type="secondary">{tip}</Typography.Text>
    </div>
  );
}