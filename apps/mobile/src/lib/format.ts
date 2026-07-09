/**
 * Date / number / currency formatters. All functions are pure and
 * locale-aware; default locale is zh-CN. We use `date-fns` for the
 * heavy lifting because it is tree-shakable and has solid zh-CN
 * support via `date-fns/locale`.
 */
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export function formatDate(value: string | Date | number | null | undefined, fallback = '—'): string {
  if (value === null || value === undefined) return fallback;
  const d = typeof value === 'string' ? parseISO(value) : value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return fallback;
  return format(d, 'yyyy-MM-dd HH:mm', { locale: zhCN });
}

export function formatDateShort(value: string | Date | number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  const d = typeof value === 'string' ? parseISO(value) : value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return format(d, 'MM-dd', { locale: zhCN });
}

export function formatRelative(value: string | Date | number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  const d = typeof value === 'string' ? parseISO(value) : value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return formatDistanceToNow(d, { addSuffix: true, locale: zhCN });
}

const CNY = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', maximumFractionDigits: 0 });

export function formatCents(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return '—';
  return CNY.format(cents / 100);
}

export function formatPercent(value: number | null | undefined, fractionDigits = 0): string {
  if (value === null || value === undefined) return '—';
  return `${value.toFixed(fractionDigits)}%`;
}

export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
