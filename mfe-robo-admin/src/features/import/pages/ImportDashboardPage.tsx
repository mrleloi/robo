import { Chip } from '@heroui/react';
import { FileUp, Plus } from 'lucide-react';
import { useNavigate } from 'react-router';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { FilterBar } from '../../../core/components/FilterBar';
import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { PageHeader } from '../../../core/components/PageHeader';
import { useListPageParams } from '../../../core/hooks/useListPageParams';
import { renderStatusBadge } from '../../../core/utils/columnRenderers';
import { useImportBatches } from '../hooks/useImport';
import { importTypeOptions, type ImportBatch } from '../types/import.types';

const columns: Column<ImportBatch>[] = [
  {
    key: 'id',
    label: 'ID',
    render: (value) => (value as string).slice(0, 8) + '...',
  },
  {
    key: 'type',
    label: 'Type',
    render: (value) => (
      <Chip variant="soft" size="sm">
        {value as string}
      </Chip>
    ),
  },
  { key: 'fileName', label: 'File' },
  {
    key: 'status',
    label: 'Status',
    render: renderStatusBadge,
  },
  { key: 'totalRecords', label: 'Records' },
  {
    key: 'successRecords',
    label: 'Success/Error',
    render: (_value, row) => (
      <span>
        <span className="text-success">{row.successRecords}</span>
        {' / '}
        <span className="text-danger">{row.errorRecords}</span>
      </span>
    ),
  },
  {
    key: 'createdAt',
    label: 'Date',
    render: (value) => new Date(value as string).toLocaleDateString(),
  },
];

const typeOptions = [{ label: 'All', value: '' }, ...importTypeOptions];

const statusOptions = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Processing', value: 'PROCESSING' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Failed', value: 'FAILED' },
];

export default function ImportDashboardPage() {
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
  } = useListPageParams({ filterKeys: ['type', 'status'] });

  const { data, isLoading } = useImportBatches({
    page,
    limit,
    type: (filterValues.type as ImportBatch['type']) || undefined,
    status: filterValues.status || undefined,
    orderBy: sortBy !== 'createdAt' ? sortBy : undefined,
    order: (sortOrder.toUpperCase() as 'ASC' | 'DESC') ?? undefined,
  });

  return (
    <div>
      <PageHeader
        title="Import"
        description="Import data from CSV files"
        actions={
          <PermissionGate permission="import:execute">
            <Button
              color="primary"
              startContent={<Plus size={16} />}
              onPress={() => navigate('/import/new')}
            >
              New Import
            </Button>
          </PermissionGate>
        }
      />

      <FilterBar
        filters={[
          { key: 'type', label: 'Type', type: 'select', options: typeOptions },
          { key: 'status', label: 'Status', type: 'select', options: statusOptions },
        ]}
        values={filterValues}
        onChange={handleFilterChange}
        onReset={handleFilterReset}
      />

      <DataTable<ImportBatch>
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        rowKey="id"
        onRowClick={(row) => navigate(`/import/${row.id}`)}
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
            icon={<FileUp />}
            title="No import batches"
            description="Start a new import to see results here."
          />
        }
      />
    </div>
  );
}
