import * as React from 'react';
import { Button, type ButtonProps } from 'antd';

export interface LoadingButtonProps extends Omit<ButtonProps, 'loading'> {
  /** When true, the button shows a spinner and is non-interactive. */
  loading?: boolean;
  /** When true, clicking the button invokes `onClick` and blocks re-entry until the promise resolves. */
  onClick?: (e: React.MouseEvent<HTMLElement>) => void | Promise<unknown>;
}

/**
 * LoadingButton — Button with built-in promise-aware loading state.
 *
 * Unlike plain AntD Button, you can pass an `onClick` that returns a
 * Promise and the button will automatically enter the loading state
 * until the promise settles. Prevents double-submit on flaky networks.
 */
export function LoadingButton({
  loading,
  onClick,
  children,
  disabled,
  ...rest
}: LoadingButtonProps): React.ReactElement {
  const [internalLoading, setInternalLoading] = React.useState(false);
  const isLoading = loading ?? internalLoading;

  const handleClick = React.useCallback(
    async (e: React.MouseEvent<HTMLElement>) => {
      if (!onClick) return;
      const result = onClick(e);
      if (result instanceof Promise) {
        try {
          setInternalLoading(true);
          await result;
        } finally {
          setInternalLoading(false);
        }
      }
    },
    [onClick]
  );

  return (
    <Button {...rest} loading={isLoading} disabled={disabled || isLoading} onClick={handleClick}>
      {children}
    </Button>
  );
}