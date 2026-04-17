import { Chip } from '@heroui/react';
import { Briefcase } from 'lucide-react';
import { useNavigate } from 'react-router';

import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { FilterBar } from '../../../core/components/FilterBar';
import { PageHeader } from '../../../core/components/PageHeader';
import { useListPageParams } from '../../../core/hooks/useListPageParams';
import { useHoldings } from '../hooks/useHoldings';
import type { AccountHoldingSummary } from '../types/holdings.types';

const formatCurrency = (value: number, currency: string) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);

const columns: Column<AccountHoldingSummary>[] = [
  { key: 'accountName', label: 'Account' },
  { key: 'clientName', label: 'Client' },
  {
    key: 'totalValue',
    label: 'Total Value',
    render: (value, row) => formatCurrency(value as number, row.currency),
  },
  {
    key: 'currency',
    label: 'Currency',
    render: (value) => (
      <Chip variant="soft" size="sm">
        {value as string}
      </Chip>
    ),
  },
  { key: 'holdingsCount', label: 'Holdings Count' },
  {
    key: 'lastUpdated',
    label: 'Updated',
    render: (value) => new Date(value as string).toLocaleDateString(),
  },
];

export default function HoldingsOverviewPage() {
  const navigate = useNavigate();

  const {
    filterValues,
    page,
    limit,
    sortBy,
    sortOrder,
    handleFilterChange,
    handleFilterReset,
    handlePageChange,
    handleSortChange,
  } = useListPageParams({
    filterKeys: ['search'],
    defaultSortBy: 'lastUpdated',
  });

  const { data, isLoading } = useHoldings({
    page,
    limit,
    search: filterValues.search || undefined,
    orderBy: sortBy !== 'lastUpdated' ? sortBy : undefined,
    order: (sortOrder.toUpperCase() as 'ASC' | 'DESC') ?? undefined,
  });

  return (
    <div>
      <PageHeader title="Holdings" description="View account holdings and portfolio positions" />

      <FilterBar
        filters={[
          {
            key: 'search',
            label: 'Search',
            type: 'search',
            placeholder: 'Search accounts or clients...',
          },
        ]}
        values={filterValues}
        onChange={handleFilterChange}
        onReset={handleFilterReset}
      />

      <DataTable<AccountHoldingSummary>
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        rowKey="accountId"
        onRowClick={(row) => navigate(`/holdings/${row.accountId}`)}
        pagination={{
          page,
          pageSize: limit,
          total: data?.total ?? 0,
          onPageChange: handlePageChange,
        }}
        sorting={{
          sortBy,
          sortOrder,
          onSortChange: handleSortChange,
        }}
        emptyState={
          <EmptyState
            icon={<Briefcase />}
            title="No holdings found"
            description="Account holdings will appear here once data is available."
          />
        }
      />
    </div>
  );
}
