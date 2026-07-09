'use client';

import { Result, Button } from 'antd';

interface ErrorStateProps {
  title?: string;
  subTitle?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = '加载失败',
  subTitle = '请稍后重试，或联系管理员',
  onRetry,
}: ErrorStateProps) {
  return (
    <Result
      status="error"
      title={title}
      subTitle={subTitle}
      extra={
        onRetry ? (
          <Button type="primary" onClick={onRetry}>
            重试
          </Button>
        ) : null
      }
    />
  );
}