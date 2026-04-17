import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import type { InstrumentPrice } from '../types/instrument.types';

interface PriceHistoryTableProps {
  readonly prices: InstrumentPrice[];
  readonly isLoading?: boolean;
}

const columns: Column<InstrumentPrice>[] = [
  {
    key: 'date',
    label: 'Date',
    render: (value) => new Date(value as string).toLocaleDateString(),
  },
  {
    key: 'price',
    label: 'Price',
    render: (value) => {
      const price = value as number;
      return price.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 4,
      });
    },
    className: 'text-right',
  },
];

export function PriceHistoryTable({ prices, isLoading = false }: PriceHistoryTableProps) {
  return (
    <DataTable<InstrumentPrice>
      columns={columns}
      data={prices}
      isLoading={isLoading}
      rowKey="id"
      emptyState={
        <EmptyState
          title="No price history"
          description="No price data available for this instrument."
        />
      }
    />
  );
}
