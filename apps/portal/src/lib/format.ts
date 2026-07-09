/**
 * Display formatters shared by the customer portal.
 *
 * Customer-facing tone: we lean on zh-CN conventions (full-width space,
 * "¥" prefix, 24-hour dates). Server-side code MUST pass a `Date` or
 * ISO string; we never trust the input format.
 */

import { format, formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export function formatDate(d: Date | string, pattern = 'yyyy-MM-dd'): string {
  return format(new Date(d), pattern, { locale: zhCN });
}

/** "2026年7月8日" style, used on landing / detail headers. */
export function formatDateLong(d: Date | string): string {
  return format(new Date(d), 'yyyy年M月d日', { locale: zhCN });
}

/** "今天 14:30" / "昨天 09:15" / "7 天前" — friendly relative time. */
export function formatRelative(d: Date | string): string {
  return formatDistanceToNow(new Date(d), {
    addSuffix: true,
    locale: zhCN,
  });
}

export function formatCurrency(cents: number, currency = 'CNY'): string {
  const symbolMap: Record<string, string> = {
    CNY: '¥',
    USD: '$',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
  };
  const symbol = symbolMap[currency] ?? '';
  const amount = (cents / 100).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${symbol}${amount}`;
}

/**
 * Input is a 0..1 fraction. Output as "60%". For pre-multiplied percents
 * use `formatPercentRaw`.
 */
export function formatPercent(value: number, decimals = 0): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

/** "60%" — accepts a number already expressed as a percent (0..100). */
export function formatPercentRaw(value: number, decimals = 0): string {
  return `${value.toFixed(decimals)}%`;
}