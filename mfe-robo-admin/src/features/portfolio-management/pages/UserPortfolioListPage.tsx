import { useState } from 'react';

import { Button, Chip } from '@heroui/react';
import { Briefcase, CheckCircle, Download } from 'lucide-react';
import { Link, useNavigate } from 'react-router';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { useCurrentUser } from '../../../core/auth/hooks/useCurrentUser';
import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { FilterBar } from '../../../core/components/FilterBar';
import { PageHeader } from '../../../core/components/PageHeader';
import { useListPageParams } from '../../../core/hooks/useListPageParams';
import {
  renderOptionalText,
  renderRiskLevel,
  renderStatusBadge,
  riskLevelOptions,
} from '../../../core/utils/columnRenderers';
import {
  useActivatePortfolios,
  useExportPortfolioAllocations,
  useExportUserPortfolios,
  useUserPortfolios,
} from '../hooks/useUserPortfolios';
import type { UserPortfolio } from '../types/user-portfolio.types';

const statusOptions = [
  { label: 'All', value: '' },
  { label: 'Draft', value: 'draft' },
  { label: 'Active', value: 'active' },
  { label: 'Rebalancing', value: 'rebalancing' },
  { label: 'Closed', value: 'closed' },
];

const columns: Column<UserPortfolio>[] = [
  {
    key: 'id',
    label: 'Portfolio ID',
    render: (value) => (
      <Link
        to={`/user-portfolios/${value as string}`}
        className="text-primary hover:underline"
        onClick={(e) => e.stopPropagation()}
      >
        {value as string}
      </Link>
    ),
  },
  { key: 'userName', label: 'Assigned User', render: renderOptionalText },
  { key: 'status', label: 'Status', render: renderStatusBadge },
  {
    key: 'isPrimary',
    label: 'Primary',
    render: (value) => (
      <Chip size="sm" color={value ? 'success' : 'default'} variant="soft">
        {value ? 'Yes' : 'No'}
      </Chip>
    ),
  },
  { key: 'riskLevel', label: 'Risk Level', render: renderRiskLevel },
  {
    key: 'createdAt',
    label: 'Created',
    render: (value) => new Date(value as string).toLocaleDateString(),
  },
];

export default function UserPortfolioListPage() {
  const navigate = useNavigate();
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const activateMutation = useActivatePortfolios();
  const exportMutation = useExportUserPortfolios();
  const allocationsMutation = useExportPortfolioAllocations();
  const { isBackOffice } = useCurrentUser();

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
    filterKeys: ['search', 'riskLevel', 'status'],
    sortByParam: 'sortBy',
    sortOrderParam: 'sortOrder',
  });

  const { data, isLoading } = useUserPortfolios({
    page,
    limit,
    search: filterValues.search || undefined,
    riskLevel: filterValues.riskLevel || undefined,
    status: filterValues.status || undefined,
    sortBy: sortBy !== 'createdAt' ? sortBy : undefined,
    sortOrder: (sortOrder.toUpperCase() as 'ASC' | 'DESC') ?? undefined,
  });

  const handleActivate = () => {
    const ids = Array.from(selectedRows);
    activateMutation.mutate(ids, {
      onSuccess: () => setSelectedRows(new Set()),
    });
  };

  return (
    <div>
      <PageHeader
        title="User Portfolios"
        description="View and manage user-assigned portfolios"
        actions={
          isBackOffice ? (
            <PermissionGate permission="reports:export">
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  onPress={() => exportMutation.mutate()}
                  isDisabled={exportMutation.isPending}
                >
                  <Download size={14} />
                  {exportMutation.isPending ? 'Exporting...' : 'Export Portfolios'}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onPress={() => allocationsMutation.mutate()}
                  isDisabled={allocationsMutation.isPending}
                >
                  <Download size={14} />
                  {allocationsMutation.isPending ? 'Exporting...' : 'Export Allocations'}
                </Button>
              </div>
            </PermissionGate>
          ) : undefined
        }
      />

      <FilterBar
        filters={[
          {
            key: 'search',
            label: 'Search',
            type: 'search',
            placeholder: 'Search by name or user...',
          },
          {
            key: 'riskLevel',
            label: 'Risk Level',
            type: 'select',
            options: riskLevelOptions,
          },
          {
            key: 'status',
            label: 'Status',
            type: 'select',
            options: statusOptions,
          },
        ]}
        values={filterValues}
        onChange={handleFilterChange}
        onReset={handleFilterReset}
      />

      <DataTable<UserPortfolio>
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        rowKey="id"
        selectable
        selectedRows={selectedRows}
        onSelectionChange={setSelectedRows}
        onRowClick={(row) => navigate(`/user-portfolios/${row.id}`)}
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
            title="No user portfolios"
            description="No user portfolios have been assigned yet."
          />
        }
        bulkActions={
          <Button
            size="sm"
            variant="primary"
            onPress={handleActivate}
            isDisabled={activateMutation.isPending}
          >
            <CheckCircle size={14} />
            {activateMutation.isPending ? 'Activating...' : 'Activate'}
          </Button>
        }
      />
    </div>
  );
}
