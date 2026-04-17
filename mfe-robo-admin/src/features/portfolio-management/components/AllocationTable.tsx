import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import type { PortfolioTemplateDetail } from '../types/portfolio-template.types';

interface AllocationTableProps {
  readonly details: PortfolioTemplateDetail[];
  readonly isLoading?: boolean;
}

const columns: Column<PortfolioTemplateDetail>[] = [
  {
    key: 'lineId',
    label: '#',
  },
  {
    key: 'instrument',
    label: 'Instrument',
    render: (_value, row) => row.instrument?.name ?? row.name ?? '-',
  },
  {
    key: 'assetClass',
    label: 'Asset Class',
    render: (value) => (value as string) ?? '-',
  },
  {
    key: 'market',
    label: 'Market',
    render: (value) => (value as string) ?? '-',
  },
  {
    key: 'weightage',
    label: 'Weight (%)',
    render: (value) => `${(Number(value) * 100).toFixed(2)}%`,
    className: 'text-right',
  },
];

export function AllocationTable({ details, isLoading = false }: AllocationTableProps) {
  return (
    <DataTable<PortfolioTemplateDetail>
      columns={columns}
      data={details}
      isLoading={isLoading}
      rowKey="lineId"
      emptyState={
        <EmptyState
          title="No allocations"
          description="No instrument allocations have been configured for this template."
        />
      }
    />
  );
}
