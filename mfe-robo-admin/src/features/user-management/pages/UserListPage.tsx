import { useState } from 'react';

import { Chip } from '@heroui/react';
import { Download, Plus, Upload, Users } from 'lucide-react';
import { useNavigate } from 'react-router';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { FilterBar } from '../../../core/components/FilterBar';
import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { PageHeader } from '../../../core/components/PageHeader';
import { useListPageParams } from '../../../core/hooks/useListPageParams';
import { BulkImportUsersModal } from '../components/BulkImportUsersModal';
import { UserFormModal } from '../components/UserFormModal';
import { useExportUsers, useRoleMap, useRoles, useUsers } from '../hooks/useUsers';
import type { AdminUser } from '../types/user.types';

export default function UserListPage() {
  const navigate = useNavigate();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);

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
    filterKeys: ['search', 'role'],
    limit: 50,
    sortByParam: 'sortBy',
    sortOrderParam: 'order',
  });

  const { data: roles = [] } = useRoles();
  const roleMap = useRoleMap();

  const roleFilterOptions = [
    { label: 'All Roles', value: '' },
    ...roles.map((r) => ({ label: r.displayName, value: r.id })),
  ];

  const { data: users = [], isLoading } = useUsers({
    page,
    limit,
    role: filterValues.role || undefined,
    search: filterValues.search || undefined,
    orderBy: searchParams.get('sortBy') ?? 'createdAt',
    order: (searchParams.get('order')?.toUpperCase() as 'ASC' | 'DESC') ?? 'DESC',
  });

  const exportMutation = useExportUsers();

  const columns: Column<AdminUser>[] = [
    {
      key: 'username',
      label: 'Username',
      render: (_value, row) => (
        <div>
          <p className="font-medium">{row.username}</p>
        </div>
      ),
    },
    {
      key: 'firstName',
      label: 'Name',
      render: (_value, row) => {
        const name =
          row.firstName && row.lastName
            ? `${row.firstName} ${row.lastName}`
            : (row.firstName ?? '-');
        return <span>{name}</span>;
      },
    },
    {
      key: 'roleId',
      label: 'Role',
      render: (_value, row) => (
        <Chip variant="soft" size="sm" color="accent">
          {roleMap[row.roleId] ?? row.roleId}
        </Chip>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (value) => {
        const status = (value as string) ?? 'active';
        const colorMap: Record<string, 'success' | 'danger' | 'warning' | 'default'> = {
          active: 'success',
          inactive: 'danger',
          suspended: 'warning',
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

  return (
    <div>
      <PageHeader
        title="User Management"
        description={`${users.length} admin users`}
        actions={
          <div className="flex items-center gap-2">
            <PermissionGate permission="users:manage">
              <Button
                variant="ghost"
                size="sm"
                startContent={<Upload size={16} />}
                onPress={() => setIsImportOpen(true)}
              >
                Import
              </Button>
              <Button
                variant="ghost"
                size="sm"
                startContent={<Download size={16} />}
                onPress={() => exportMutation.mutate({ format: 'csv' })}
                isLoading={exportMutation.isPending}
              >
                Export
              </Button>
            </PermissionGate>
            <PermissionGate permission="users:create">
              <Button
                color="primary"
                startContent={<Plus size={16} />}
                onPress={() => setIsCreateOpen(true)}
              >
                Add User
              </Button>
            </PermissionGate>
          </div>
        }
      />

      <FilterBar
        filters={[
          { key: 'search', label: 'Search', type: 'search', placeholder: 'Search users...' },
          { key: 'role', label: 'Role', type: 'select', options: roleFilterOptions },
        ]}
        values={filterValues}
        onChange={handleFilterChange}
        onReset={handleFilterReset}
      />

      <DataTable<AdminUser>
        columns={columns}
        data={users}
        isLoading={isLoading}
        rowKey="id"
        onRowClick={(row) => navigate(`/user-management/${row.id}`)}
        pagination={{
          page,
          pageSize: limit,
          total: users.length,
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
            title="No users found"
            description="No users match your current filters."
          />
        }
      />

      <UserFormModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />
      <BulkImportUsersModal isOpen={isImportOpen} onClose={() => setIsImportOpen(false)} />
    </div>
  );
}
