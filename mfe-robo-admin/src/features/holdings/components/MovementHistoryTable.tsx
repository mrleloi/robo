import { Chip } from '@heroui/react';
import { ArrowLeftRight } from 'lucide-react';

import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import type { AccountMovement } from '../types/holdings.types';

const formatCurrency = (value: number, currency: string) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);

const columns: Column<AccountMovement>[] = [
  {
    key: 'type',
    label: 'Type',
    render: (value) => (
      <Chip variant="soft" size="sm">
        {value as string}
      </Chip>
    ),
  },
  {
    key: 'amount',
    label: 'Amount',
    render: (value, row) => formatCurrency(value as number, row.currency),
  },
  {
    key: 'currency',
    label: 'Currency',
    render: (value) => (value as string) ?? '-',
  },
  {
    key: 'description',
    label: 'Description',
    render: (value) => (value as string) ?? '-',
  },
  {
    key: 'date',
    label: 'Date',
    render: (value) => new Date(value as string).toLocaleDateString(),
  },
];

interface MovementHistoryTableProps {
  readonly movements: AccountMovement[];
  readonly isLoading: boolean;
  readonly pagination?: {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
  };
}

export function MovementHistoryTable({
  movements,
  isLoading,
  pagination,
}: MovementHistoryTableProps) {
  return (
    <DataTable<AccountMovement>
      columns={columns}
      data={movements}
      isLoading={isLoading}
      rowKey="id"
      pagination={pagination}
      emptyState={
        <EmptyState
          icon={<ArrowLeftRight />}
          title="No movements"
          description="No account movements recorded yet."
        />
      }
    />
  );
}
