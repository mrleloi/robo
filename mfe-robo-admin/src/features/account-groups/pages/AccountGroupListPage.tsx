import { useState } from 'react';

import { FolderOpen, Plus } from 'lucide-react';
import { useNavigate } from 'react-router';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { FilterBar } from '../../../core/components/FilterBar';
import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { PageHeader } from '../../../core/components/PageHeader';
import { useListPageParams } from '../../../core/hooks/useListPageParams';
import { AccountGroupFormModal } from '../components/AccountGroupFormModal';
import { useAccountGroups, useCreateAccountGroup } from '../hooks/useAccountGroups';
import type { AccountGroup } from '../types/account-group.types';

const columns: Column<AccountGroup>[] = [
  { key: 'name', label: 'Name' },
  {
    key: 'description',
    label: 'Description',
    render: (value) => (value as string) ?? '-',
  },
  {
    key: 'createdAt',
    label: 'Created',
    render: (value) => new Date(value as string).toLocaleDateString(),
  },
];

export default function AccountGroupListPage() {
  const navigate = useNavigate();
  const [isFormOpen, setIsFormOpen] = useState(false);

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
    filterKeys: ['search'],
    sortByParam: 'sortBy',
    sortOrderParam: 'order',
  });

  const { data, isLoading } = useAccountGroups({
    page,
    limit,
    search: filterValues.search || undefined,
    sortBy: searchParams.get('sortBy') ?? undefined,
    order: (searchParams.get('order') as 'asc' | 'desc') ?? undefined,
  });

  const createMutation = useCreateAccountGroup();

  const handleCreate = (data: { name: string; description?: string }) => {
    createMutation.mutate(data, {
      onSuccess: () => setIsFormOpen(false),
    });
  };

  return (
    <div>
      <PageHeader
        title="Account Groups"
        description="Manage account groups and their members"
        actions={
          <PermissionGate permission="account-groups:create">
            <Button
              color="primary"
              startContent={<Plus size={16} />}
              onPress={() => setIsFormOpen(true)}
            >
              Add Group
            </Button>
          </PermissionGate>
        }
      />

      <FilterBar
        filters={[
          { key: 'search', label: 'Search', type: 'search', placeholder: 'Search groups...' },
        ]}
        values={filterValues}
        onChange={handleFilterChange}
        onReset={handleFilterReset}
      />

      <DataTable<AccountGroup>
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        rowKey="id"
        onRowClick={(row) => navigate(`/account-groups/${row.id}`)}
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
            icon={<FolderOpen />}
            title="No account groups"
            description="Create your first account group to get started."
          />
        }
      />

      <AccountGroupFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleCreate}
        isSubmitting={createMutation.isPending}
      />
    </div>
  );
}
