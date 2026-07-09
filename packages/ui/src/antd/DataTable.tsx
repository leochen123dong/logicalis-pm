import * as React from 'react';
import { Table, type TableProps, Spin } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { EmptyState } from '../common/EmptyState.js';

export interface DataTableProps<T = Record<string, unknown>>
  extends Omit<TableProps<T>, 'columns' | 'dataSource' | 'loading' | 'pagination' | 'rowKey'> {
  columns: ColumnsType<T>;
  dataSource?: readonly T[];
  loading?: boolean;
  rowKey?: string | ((record: T) => string);
  pageSize?: number;
  pageSizeOptions?: number[];
  showPagination?: boolean;
  emptyTitle?: React.ReactNode;
  emptyAction?: React.ReactNode;
  pagination?: TableProps<T>['pagination'];
}

/**
 * DataTable — AntD Table wrapper with opinionated defaults.
 *
 *   - Loading state shows a centred spinner overlay.
 *   - Empty state uses the branded `EmptyState` component.
 *   - Pagination defaults to 20/page and is configurable via props.
 *   - Selection column is opted-in via `rowSelection`.
 */
export function DataTable<T = Record<string, unknown>>({
  columns,
  dataSource,
  loading,
  rowKey = 'id',
  pageSize = 20,
  pageSizeOptions = [10, 20, 50, 100],
  showPagination = true,
  emptyTitle,
  emptyAction,
  ...rest
}: DataTableProps<T>): React.ReactElement {
  const paginationConfig = showPagination
    ? {
        pageSize,
        pageSizeOptions,
        showSizeChanger: true,
        showTotal: (total: number, range: [number, number]) => `第 ${range[0]}-${range[1]} 条 / 共 ${total} 条`,
        ...(typeof rest.pagination === 'object' && rest.pagination !== null ? rest.pagination : {}),
      }
    : false;

  // When there's no data and we're not loading, render the EmptyState
  // directly so we get the right vertical padding.
  const isEmpty = !loading && (!dataSource || dataSource.length === 0);

  if (isEmpty) {
    return (
      <EmptyState
        title={emptyTitle ?? '暂无数据'}
        description="当前筛选条件下没有匹配记录，尝试调整查询条件或清空筛选器。"
        action={emptyAction}
      />
    );
  }

  return (
    <Spin spinning={!!loading} tip="加载中…">
      <Table<T>
        {...rest}
        columns={columns}
        dataSource={dataSource as T[] | undefined}
        rowKey={rowKey as string}
        pagination={paginationConfig}
        size="middle"
      />
    </Spin>
  );
}