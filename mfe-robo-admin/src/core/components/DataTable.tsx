import { useMemo, type ReactNode } from 'react';

import { Pagination, Table } from '@heroui/react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

import { EmptyState } from './EmptyState';
import { LoadingState } from './LoadingState';

export interface Column<T> {
  readonly key: string;
  readonly label: string;
  readonly sortable?: boolean;
  readonly render?: (value: unknown, row: T) => ReactNode;
  readonly className?: string;
}

export interface PaginationConfig {
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
  readonly onPageChange: (page: number) => void;
}

export interface SortConfig {
  readonly sortBy: string;
  readonly sortOrder: 'asc' | 'desc';
  readonly onSortChange: (sortBy: string, sortOrder: 'asc' | 'desc') => void;
}

export interface DataTableProps<T> {
  readonly columns: Column<T>[];
  readonly data: T[];
  readonly isLoading?: boolean;
  readonly pagination?: PaginationConfig;
  readonly sorting?: SortConfig;
  readonly emptyState?: ReactNode;
  readonly onRowClick?: (row: T) => void;
  readonly selectable?: boolean;
  readonly selectedRows?: Set<string>;
  readonly onSelectionChange?: (selected: Set<string>) => void;
  readonly bulkActions?: ReactNode;
  readonly rowKey?: string | ((row: T) => string);
}

function getRowKey<T>(row: T, index: number, rowKey?: string | ((row: T) => string)): string {
  if (!rowKey) return String(index);
  if (typeof rowKey === 'function') return rowKey(row);
  return String((row as Record<string, unknown>)[rowKey] ?? index);
}

function SortIcon({
  columnKey,
  sorting,
}: {
  readonly columnKey: string;
  readonly sorting?: SortConfig;
}) {
  if (!sorting || sorting.sortBy !== columnKey) {
    return <ArrowUpDown size={14} className="ml-1 text-foreground/30" />;
  }
  return sorting.sortOrder === 'asc' ? (
    <ArrowUp size={14} className="ml-1" />
  ) : (
    <ArrowDown size={14} className="ml-1" />
  );
}

export function DataTable<T>({
  columns,
  data,
  isLoading = false,
  pagination,
  sorting,
  emptyState,
  onRowClick,
  selectable = false,
  selectedRows,
  onSelectionChange,
  bulkActions,
  rowKey,
}: DataTableProps<T>) {
  const totalPages = pagination ? Math.ceil(pagination.total / pagination.pageSize) : 1;

  const allRowKeys = useMemo(
    () => data.map((row, index) => getRowKey(row, index, rowKey)),
    [data, rowKey],
  );

  const allSelected = useMemo(() => {
    if (!selectedRows || allRowKeys.length === 0) return false;
    return allRowKeys.every((key) => selectedRows.has(key));
  }, [selectedRows, allRowKeys]);

  const someSelected = useMemo(() => {
    if (!selectedRows || allRowKeys.length === 0) return false;
    return allRowKeys.some((key) => selectedRows.has(key)) && !allSelected;
  }, [selectedRows, allRowKeys, allSelected]);

  const handleSelectAll = () => {
    if (!onSelectionChange) return;
    if (allSelected) {
      onSelectionChange(new Set());
    } else {
      onSelectionChange(new Set(allRowKeys));
    }
  };

  const handleSelectRow = (key: string) => {
    if (!onSelectionChange || !selectedRows) return;
    const next = new Set(selectedRows);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    onSelectionChange(next);
  };

  const handleSortClick = (columnKey: string) => {
    if (!sorting) return;
    if (sorting.sortBy === columnKey) {
      sorting.onSortChange(columnKey, sorting.sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      sorting.onSortChange(columnKey, 'asc');
    }
  };

  if (isLoading) {
    return <LoadingState type="table" />;
  }

  if (data.length === 0) {
    return <>{emptyState ?? <EmptyState title="No data" description="No records found." />}</>;
  }

  return (
    <div className="relative">
      <Table className="bg-white rounded-lg shadow-sm overflow-hidden">
        <Table.ScrollContainer>
          <Table.Content
            aria-label="Data table"
            className="w-full"
            onRowAction={
              onRowClick
                ? (key) => {
                    const index = data.findIndex(
                      (row, i) => getRowKey(row, i, rowKey) === String(key),
                    );
                    if (index !== -1) onRowClick(data[index]);
                  }
                : undefined
            }
          >
            <Table.Header>
              {/* Selection checkbox column */}
              {selectable && (
                <Table.Column
                  key="__selection__"
                  id="__selection__"
                  className="w-12 px-3 py-3 text-sm font-semibold bg-default-100"
                >
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = someSelected;
                    }}
                    onChange={handleSelectAll}
                    aria-label="Select all rows"
                    className="w-4 h-4 cursor-pointer accent-primary"
                  />
                </Table.Column>
              )}
              {columns.map((column) => (
                <Table.Column
                  key={column.key}
                  id={column.key}
                  className={`px-3 md:px-4 py-3 text-xs md:text-sm font-semibold bg-default-100 ${
                    column.sortable !== false && sorting
                      ? 'cursor-pointer select-none hover:bg-default-200'
                      : ''
                  } ${column.className ?? ''}`}
                >
                  {column.sortable !== false && sorting ? (
                    <button
                      type="button"
                      className="flex items-center gap-0.5 bg-transparent border-none cursor-pointer p-0 font-semibold text-inherit"
                      onClick={() => handleSortClick(column.key)}
                    >
                      {column.label}
                      <SortIcon columnKey={column.key} sorting={sorting} />
                    </button>
                  ) : (
                    column.label
                  )}
                </Table.Column>
              ))}
            </Table.Header>
            <Table.Body className="divide-y divide-default-200">
              {data.map((row, index) => {
                const key = getRowKey(row, index, rowKey);
                const isSelected = selectedRows?.has(key) ?? false;

                return (
                  <Table.Row
                    key={key}
                    className={`transition-colors ${
                      isSelected ? 'bg-primary/5' : ''
                    } ${onRowClick ? 'hover:bg-default-50 cursor-pointer' : 'hover:bg-default-50'}`}
                    id={key}
                  >
                    {/* Selection checkbox cell */}
                    {selectable && (
                      <Table.Cell key={`${key}-selection`} className="px-3 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectRow(key)}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Select row ${key}`}
                          className="w-4 h-4 cursor-pointer accent-primary"
                        />
                      </Table.Cell>
                    )}
                    {columns.map((column) => {
                      const value = (row as Record<string, unknown>)[column.key];
                      return (
                        <Table.Cell
                          key={column.key}
                          className={`px-3 md:px-4 py-3 text-xs md:text-sm text-foreground/80 ${column.className ?? ''}`}
                        >
                          {column.render ? column.render(value, row) : String(value ?? '')}
                        </Table.Cell>
                      );
                    })}
                  </Table.Row>
                );
              })}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>

      {/* Pagination */}
      {pagination && totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-default-200">
          <Pagination.Summary className="text-sm text-foreground/60">
            Showing {(pagination.page - 1) * pagination.pageSize + 1} to{' '}
            {Math.min(pagination.page * pagination.pageSize, pagination.total)} of{' '}
            {pagination.total} results
          </Pagination.Summary>
          <Pagination>
            <Pagination.Content>
              <Pagination.Item>
                <Pagination.Previous
                  onPress={() => pagination.onPageChange(Math.max(1, pagination.page - 1))}
                  isDisabled={pagination.page <= 1}
                >
                  <Pagination.PreviousIcon />
                </Pagination.Previous>
              </Pagination.Item>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((page) => {
                  // Show first, last, and pages around current
                  if (page === 1 || page === totalPages) return true;
                  if (Math.abs(page - pagination.page) <= 1) return true;
                  return false;
                })
                .reduce<{ key: string; value: number | 'ellipsis' }[]>((acc, page, idx, arr) => {
                  if (idx > 0) {
                    const prev = arr[idx - 1];
                    if (page - prev > 1) {
                      acc.push({ key: `ellipsis-after-${prev}`, value: 'ellipsis' });
                    }
                  }
                  acc.push({ key: `page-${page}`, value: page });
                  return acc;
                }, [])
                .map((item) =>
                  item.value === 'ellipsis' ? (
                    <Pagination.Item key={item.key}>
                      <Pagination.Ellipsis />
                    </Pagination.Item>
                  ) : (
                    <Pagination.Item key={item.key}>
                      <Pagination.Link
                        isActive={item.value === pagination.page}
                        onPress={() => pagination.onPageChange(item.value as number)}
                      >
                        {item.value}
                      </Pagination.Link>
                    </Pagination.Item>
                  ),
                )}
              <Pagination.Item>
                <Pagination.Next
                  onPress={() => pagination.onPageChange(Math.min(totalPages, pagination.page + 1))}
                  isDisabled={pagination.page >= totalPages}
                >
                  <Pagination.NextIcon />
                </Pagination.Next>
              </Pagination.Item>
            </Pagination.Content>
          </Pagination>
        </div>
      )}

      {/* Bulk actions floating bar */}
      {selectable && selectedRows && selectedRows.size > 0 && bulkActions && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-foreground text-background px-5 py-3 rounded-xl shadow-lg">
          <span className="text-sm font-medium">{selectedRows.size} selected</span>
          <div className="w-px h-5 bg-background/20" />
          {bulkActions}
        </div>
      )}
    </div>
  );
}
