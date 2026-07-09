import * as React from 'react';
import { Input, Space, Button } from 'antd';
import { SearchOutlined, ReloadOutlined, FilterOutlined } from '@ant-design/icons';

export interface FilterBarProps {
  /** Placeholder for the main search input. */
  searchPlaceholder?: string;
  /** Current search value (controlled). */
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  /** Optional extra filter slots (selects, date pickers, …). */
  children?: React.ReactNode;
  onReset?: () => void;
  onApply?: () => void;
  loading?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * FilterBar — Search + filter chips row used above every list view.
 *
 *   <FilterBar
 *     searchValue={q}
 *     onSearchChange={setQ}
 *     onApply={() => refetch()}
 *   >
 *     <Select ... />
 *     <DatePicker.RangePicker ... />
 *   </FilterBar>
 */
export function FilterBar({
  searchPlaceholder = '搜索…',
  searchValue,
  onSearchChange,
  children,
  onReset,
  onApply,
  loading = false,
  className,
  style,
}: FilterBarProps): React.ReactElement {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 8,
        padding: 12,
        background: '#FAFAFA',
        borderRadius: 6,
        marginBottom: 16,
        ...style,
      }}
    >
      <Input
        allowClear
        prefix={<SearchOutlined />}
        placeholder={searchPlaceholder}
        value={searchValue}
        onChange={(e) => onSearchChange?.(e.target.value)}
        onPressEnter={() => onApply?.()}
        style={{ width: 280 }}
      />
      {children && (
        <Space wrap>
          {children}
        </Space>
      )}
      <div style={{ flex: 1 }} />
      {onReset && (
        <Button icon={<ReloadOutlined />} onClick={onReset} disabled={loading}>
          重置
        </Button>
      )}
      {onApply && (
        <Button type="primary" icon={<FilterOutlined />} onClick={onApply} loading={loading}>
          筛选
        </Button>
      )}
    </div>
  );
}