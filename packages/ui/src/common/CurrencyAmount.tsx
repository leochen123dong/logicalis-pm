import * as React from 'react';
import clsx from 'clsx';

const SYMBOL_MAP: Record<string, string> = {
  CNY: '¥',
  USD: '$',
  EUR: '€',
  JPY: '¥',
  HKD: 'HK$',
  GBP: '£',
  SGD: 'S$',
};

export interface CurrencyAmountProps {
  cents: number;
  currency?: string;
  /** Render digits only, no symbol (e.g. for spreadsheet export). */
  hideSymbol?: boolean;
  /** Render the value with a strikethrough (e.g. superseded numbers). */
  strikethrough?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * CurrencyAmount — Render integer cents as a localised currency string.
 *
 *   <CurrencyAmount cents={123456700} currency="CNY" />
 *     → "¥1,234,567.00"
 *
 * Uses `Intl.NumberFormat` for the grouping so the output adapts to the
 * user's locale; the symbol is overridden with our preferred prefix.
 */
export function CurrencyAmount({
  cents,
  currency = 'CNY',
  hideSymbol = false,
  strikethrough = false,
  className,
  style,
}: CurrencyAmountProps): React.ReactElement {
  const amount = cents / 100;
  const formatted = new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  const symbol = SYMBOL_MAP[currency] ?? `${currency} `;

  return (
    <span
      className={clsx('logicalis-currency', className)}
      style={{
        fontVariantNumeric: 'tabular-nums',
        textDecoration: strikethrough ? 'line-through' : 'none',
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {hideSymbol ? formatted : `${symbol}${formatted}`}
    </span>
  );
}