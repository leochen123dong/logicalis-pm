/**
 * @logicalis/ui — Public surface.
 *
 * Re-exports design tokens, AntD-wrapped dashboard primitives, shadcn-
 * style portal primitives, and shared utility components.
 *
 * Apps should import as:
 *   import { PageHeader, DataTable } from '@logicalis/ui';
 *   import { colors } from '@logicalis/ui/theme/tokens';
 *   import { antdTheme } from '@logicalis/ui/theme/antd';
 *   import tailwindPreset from '@logicalis/ui/theme/tailwind-preset';
 */

// Theme tokens
export * from './theme/tokens.js';
export { antdTheme } from './theme/antd-theme.js';
export type { AntdTheme } from './theme/antd-theme.js';
export { tailwindPreset } from './theme/tailwind-preset.js';

// Common
export { PageHeader } from './common/PageHeader.js';
export type { PageHeaderProps, BreadcrumbItem } from './common/PageHeader.js';
export { EmptyState } from './common/EmptyState.js';
export type { EmptyStateProps } from './common/EmptyState.js';
export { StatusTag } from './common/StatusTag.js';
export type { StatusTagProps, StatusKind } from './common/StatusTag.js';
export { HealthIndicator } from './common/HealthIndicator.js';
export type { HealthIndicatorProps, HealthValue } from './common/HealthIndicator.js';
export { DateRange } from './common/DateRange.js';
export type { DateRangeProps } from './common/DateRange.js';
export { CurrencyAmount } from './common/CurrencyAmount.js';
export type { CurrencyAmountProps } from './common/CurrencyAmount.js';
export { LoadingButton } from './common/LoadingButton.js';
export type { LoadingButtonProps } from './common/LoadingButton.js';
export { ErrorBoundary } from './common/ErrorBoundary.js';
export type { ErrorBoundaryProps, ErrorBoundaryState } from './common/ErrorBoundary.js';

// AntD wrappers
export { DataTable } from './antd/DataTable.js';
export type { DataTableProps } from './antd/DataTable.js';
export { FormDrawer } from './antd/FormDrawer.js';
export type { FormDrawerProps } from './antd/FormDrawer.js';
export { FilterBar } from './antd/FilterBar.js';
export type { FilterBarProps } from './antd/FilterBar.js';
export { KpiCard } from './antd/KpiCard.js';
export type { KpiCardProps } from './antd/KpiCard.js';

// shadcn-style primitives
export { StatusBadge } from './shadcn/StatusBadge.js';
export type { StatusBadgeProps, BadgeKind } from './shadcn/StatusBadge.js';
export { LoadingSpinner } from './shadcn/LoadingSpinner.js';
export type { LoadingSpinnerProps } from './shadcn/LoadingSpinner.js';