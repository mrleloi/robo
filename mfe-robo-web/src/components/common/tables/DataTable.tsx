import { useState, type ReactNode } from 'react';

import SortIcon from './SortIcon';

export interface Column<T> {
  key: keyof T | string;
  label: string;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  render?: (value: unknown, row: T, index: number) => ReactNode;
  width?: string;
}

export interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  variant?: 'default' | 'with-indicator' | 'striped';
  showFooter?: boolean;
  footerContent?: ReactNode;
  minWidth?: string;
  onRowClick?: (row: T, index: number) => void;
}

export default function DataTable<T>({
  data,
  columns,
  variant = 'default',
  showFooter = false,
  footerContent,
  minWidth = '600px',
  onRowClick,
}: DataTableProps<T>) {
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(
    null,
  );

  const handleSort = (columnKey: string, sortable?: boolean) => {
    if (sortable === false) return;

    if (sortConfig?.key === columnKey) {
      setSortConfig({
        key: columnKey,
        direction: sortConfig.direction === 'asc' ? 'desc' : 'asc',
      });
    } else {
      setSortConfig({ key: columnKey, direction: 'asc' });
    }
  };

  const sortedData = [...data].sort((a, b) => {
    if (!sortConfig) return 0;

    const aValue = (a as Record<string, unknown>)[sortConfig.key];
    const bValue = (b as Record<string, unknown>)[sortConfig.key];

    if (typeof aValue === 'number' && typeof bValue === 'number') {
      return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue;
    }

    const aStr = String(aValue).toLowerCase();
    const bStr = String(bValue).toLowerCase();
    return sortConfig.direction === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr);
  });

  const getRowClassName = (index: number) => {
    const baseClass = 'transition-colors';
    const hoverClass = onRowClick ? 'hover:bg-gray-100 cursor-pointer' : 'hover:bg-gray-50';

    if (variant === 'striped') {
      return `${baseClass} ${hoverClass} ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`;
    }

    return `${baseClass} ${hoverClass}`;
  };

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full" style={{ minWidth }}>
          <thead className="bg-[#4F6971] text-white">
            <tr>
              {variant === 'with-indicator' && (
                <th className="px-4 py-3 text-sm font-semibold w-12">●</th>
              )}
              {columns.map((column) => (
                <th
                  key={String(column.key)}
                  className={`px-3 md:px-4 py-3 text-xs md:text-sm font-semibold ${
                    column.sortable !== false ? 'cursor-pointer hover:bg-[#5a7a82]' : ''
                  } text-${column.align || 'left'} ${column.width ? `w-${column.width}` : ''}`}
                  onClick={() => handleSort(String(column.key), column.sortable)}
                  colSpan={column.key === 'actions' ? 2 : 1}
                >
                  <div
                    className={`flex items-center ${
                      column.align === 'right'
                        ? 'justify-end'
                        : column.align === 'center'
                          ? 'justify-center'
                          : 'justify-start'
                    }`}
                  >
                    {column.label}
                    {column.sortable !== false && (
                      <SortIcon field={String(column.key)} sortConfig={sortConfig} />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={variant === 'striped' ? 'bg-white' : 'divide-y divide-gray-200'}>
            {sortedData.map((row, index) => (
              <tr
                key={index}
                className={getRowClassName(index)}
                onClick={() => onRowClick?.(row, index)}
              >
                {variant === 'with-indicator' && (
                  <td className="px-4 py-3">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                  </td>
                )}
                {columns.map((column) => {
                  const value = row[column.key as keyof T];
                  return (
                    <td
                      key={String(column.key)}
                      className={`px-3 md:px-4 py-3 text-xs md:text-sm text-gray-700 text-${column.align || 'left'}`}
                    >
                      {column.render ? column.render(value, row, index) : String(value || '')}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          {showFooter && footerContent && (
            <tfoot className="border-t bg-gray-50">{footerContent}</tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
