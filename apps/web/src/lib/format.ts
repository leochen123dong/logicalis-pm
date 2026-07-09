import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import relativeTime from 'dayjs/plugin/relativeTime';
import utc from 'dayjs/plugin/utc';

dayjs.extend(relativeTime);
dayjs.extend(utc);
dayjs.locale('zh-cn');

/**
 * All formatters go through `dayjs` so we have a single source of locale
 * handling. Amounts are stored in cents (integer) to avoid floating-point
 * drift; UI converts via `formatCurrency`.
 */

export function formatCurrency(
  amountCents: number | null | undefined,
  currency: string = 'CNY',
): string {
  const value = (amountCents ?? 0) / 100;
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(value: Date | string | undefined | null, fallback = '—'): string {
  if (!value) return fallback;
  return dayjs(value).format('YYYY-MM-DD');
}

export function formatDateTime(value: Date | string | undefined | null, fallback = '—'): string {
  if (!value) return fallback;
  return dayjs(value).format('YYYY-MM-DD HH:mm');
}

export function formatRelative(value: Date | string | undefined | null): string {
  if (!value) return '—';
  return dayjs(value).fromNow();
}

export function formatPercent(value: number | null | undefined, fractionDigits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${(value * 100).toFixed(fractionDigits)}%`;
}

export function truncate(value: string | undefined | null, max = 80): string {
  if (!value) return '';
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1)}…`;
}