import { Chip } from '@heroui/react';
import { Plus, Users } from 'lucide-react';
import { useNavigate } from 'react-router';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { FilterBar } from '../../../core/components/FilterBar';
import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { PageHeader } from '../../../core/components/PageHeader';
import { useListPageParams } from '../../../core/hooks/useListPageParams';
import { useClients } from '../hooks/useClients';
import type { Client } from '../types/client.types';

const statusOptions = [
  { label: 'All', value: '' },
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
  { label: 'Pending', value: 'pending' },
  { label: 'Suspended', value: 'suspended' },
];

const columns: Column<Client>[] = [
  {
    key: 'name',
    label: 'Name',
    render: (value) => (value as string) ?? '-',
  },
  {
    key: 'nric',
    label: 'NRIC',
    render: (value) => (value as string) ?? '-',
  },
  {
    key: 'gender',
    label: 'Gender',
    render: (value) => (value as string) ?? '-',
  },
  {
    key: 'status',
    label: 'Status',
    render: (value) => {
      const status = value as string;
      const colorMap: Record<string, 'success' | 'danger' | 'warning' | 'default'> = {
        active: 'success',
        inactive: 'danger',
        pending: 'warning',
        suspended: 'default',
      };
      return (
        <Chip color={colorMap[status] ?? 'default'} variant="soft" size="sm">
          {status}
        </Chip>
      );
    },
  },
  {
    key: 'createdAt',
    label: 'Created',
    render: (value) => new Date(value as string).toLocaleDateString(),
  },
];

export default function ClientListPage() {
  const navigate = useNavigate();

  const {
    filterValues,
    page,
    limit,
    searchParams,
    handleFilterChange,
    handleFilterReset,
    handlePageChange,
    handleSortChange,
  } = useListPageParams({
    filterKeys: ['search', 'status'],
    sortByParam: 'sortBy',
    sortOrderParam: 'order',
  });

  const { data, isLoading } = useClients({
    page,
    limit,
    search: filterValues.search || undefined,
    status: filterValues.status || undefined,
    sortBy: searchParams.get('sortBy') ?? undefined,
    order: (searchParams.get('order') as 'asc' | 'desc') ?? undefined,
  });

  return (
    <div>
      <PageHeader
        title="Clients"
        description="Manage client profiles and accounts"
        actions={
          <PermissionGate permission="clients:create">
            <Button variant="primary" startContent={<Plus size={16} />}>
              Add Client
            </Button>
          </PermissionGate>
        }
      />

      <FilterBar
        filters={[
          { key: 'search', label: 'Search', type: 'search', placeholder: 'Search clients...' },
          { key: 'status', label: 'Status', type: 'select', options: statusOptions },
        ]}
        values={filterValues}
        onChange={handleFilterChange}
        onReset={handleFilterReset}
      />

      <DataTable<Client>
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        rowKey="id"
        onRowClick={(row) => navigate(`/clients/${row.id}`)}
        pagination={{
          page,
          pageSize: limit,
          total: data?.total ?? 0,
          onPageChange: handlePageChange,
        }}
        sorting={{
          sortBy: searchParams.get('sortBy') ?? 'createdAt',
          sortOrder: (searchParams.get('order') as 'asc' | 'desc') ?? 'desc',
          onSortChange: handleSortChange,
        }}
        emptyState={
          <EmptyState
            icon={<Users />}
            title="No clients found"
            description="No clients match your current filters."
          />
        }
      />
    </div>
  );
}
