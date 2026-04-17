import { BarChart3 } from 'lucide-react';

import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import type { AccountHolding } from '../types/holdings.types';

const formatCurrency = (value: number, currency: string) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);

const columns: Column<AccountHolding>[] = [
  { key: 'instrumentName', label: 'Name' },
  { key: 'ticker', label: 'Ticker' },
  {
    key: 'quantity',
    label: 'Qty',
    render: (value) => new Intl.NumberFormat('en-US').format(value as number),
  },
  {
    key: 'averageCost',
    label: 'Avg Cost',
    render: (value, row) => formatCurrency(value as number, row.currency),
  },
  {
    key: 'marketPrice',
    label: 'Market Price',
    render: (value, row) => formatCurrency(value as number, row.currency),
  },
  {
    key: 'marketValue',
    label: 'Market Value',
    render: (value, row) => formatCurrency(value as number, row.currency),
  },
  {
    key: 'unrealizedPnL',
    label: 'P&L',
    render: (value, row) => {
      const pnl = value as number;
      const color = pnl >= 0 ? 'text-success' : 'text-danger';
      return <span className={color}>{formatCurrency(pnl, row.currency)}</span>;
    },
  },
];

interface HoldingBreakdownTableProps {
  readonly holdings: AccountHolding[];
  readonly isLoading: boolean;
}

export function HoldingBreakdownTable({ holdings, isLoading }: HoldingBreakdownTableProps) {
  return (
    <DataTable<AccountHolding>
      columns={columns}
      data={holdings}
      isLoading={isLoading}
      rowKey="id"
      emptyState={
        <EmptyState
          icon={<BarChart3 />}
          title="No holdings"
          description="This account has no holdings yet."
        />
      }
    />
  );
}
