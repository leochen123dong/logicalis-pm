import * as React from 'react';
import { Result, Button } from 'antd';

export interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: (error: Error, reset: () => void) => React.ReactNode;
  onError?: (error: Error, info: React.ErrorInfo) => void;
}

export interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * ErrorBoundary — Catches render-phase exceptions and shows a recovery
 * UI. Sentry-friendly: forwards to `onError` if a reporter is wired in.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    this.props.onError?.(error, info);
    // eslint-disable-next-line no-console
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  reset = (): void => {
    this.setState({ error: null });
  };

  override render(): React.ReactNode {
    const { error } = this.state;
    if (error) {
      if (this.props.fallback) {
        return this.props.fallback(error, this.reset);
      }
      return (
        <Result
          status="error"
          title="页面出现错误"
          subTitle={error.message || '请刷新页面或联系管理员。'}
          extra={
            <Button type="primary" onClick={this.reset}>
              重试
            </Button>
          }
        />
      );
    }
    return this.props.children;
  }
}