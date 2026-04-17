import { useState } from 'react';

import { Chip } from '@heroui/react';
import { useSearchParams } from 'react-router';

import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { FilterBar } from '../../../core/components/FilterBar';
import { useAuditLogs } from '../hooks/useSettings';
import type { AuditLogEntry } from '../types/settings.types';

const actionOptions = [
  { label: 'All Actions', value: '' },
  { label: 'Create', value: 'create' },
  { label: 'Update', value: 'update' },
  { label: 'Delete', value: 'delete' },
  { label: 'Login', value: 'login' },
  { label: 'Logout', value: 'logout' },
];

const columns: Column<AuditLogEntry>[] = [
  {
    key: 'username',
    label: 'User',
    render: (value) => <span className="font-medium">{value as string}</span>,
  },
  {
    key: 'action',
    label: 'Action',
    render: (value) => {
      const action = value as string;
      const colorMap: Record<string, 'success' | 'accent' | 'danger' | 'default'> = {
        create: 'success',
        update: 'accent',
        delete: 'danger',
        login: 'default',
        logout: 'default',
      };
      return (
        <Chip variant="soft" size="sm" color={colorMap[action] ?? 'default'}>
          {action}
        </Chip>
      );
    },
  },
  {
    key: 'resource',
    label: 'Resource',
    render: (value) => <span className="text-sm">{value as string}</span>,
  },
  {
    key: 'details',
    label: 'Details',
    render: (value) => (
      <span className="text-sm text-default-500 max-w-xs truncate block">
        {(value as string) ?? '-'}
      </span>
    ),
  },
  {
    key: 'ipAddress',
    label: 'IP',
    render: (value) => (
      <span className="text-sm font-mono text-default-400">{(value as string) ?? '-'}</span>
    ),
  },
  {
    key: 'timestamp',
    label: 'Timestamp',
    render: (value) => (
      <span className="text-sm text-default-400">{new Date(value as string).toLocaleString()}</span>
    ),
  },
];

export function AuditLogTab() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filterValues, setFilterValues] = useState<Record<string, string>>({
    search: searchParams.get('auditSearch') ?? '',
    action: searchParams.get('auditAction') ?? '',
  });

  const page = Number(searchParams.get('auditPage') ?? '1');
  const limit = 20;

  const { data, isLoading } = useAuditLogs({
    page,
    limit,
    userId: filterValues.search || undefined,
    action: filterValues.action || undefined,
  });

  const handleFilterChange = (newValues: Record<string, string>) => {
    setFilterValues(newValues);
    const params = new URLSearchParams(searchParams);
    if (newValues.search) params.set('auditSearch', newValues.search);
    else params.delete('auditSearch');
    if (newValues.action) params.set('auditAction', newValues.action);
    else params.delete('auditAction');
    params.set('auditPage', '1');
    setSearchParams(params);
  };

  const handleFilterReset = () => {
    setFilterValues({ search: '', action: '' });
    const params = new URLSearchParams(searchParams);
    params.delete('auditSearch');
    params.delete('auditAction');
    params.delete('auditPage');
    setSearchParams(params);
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('auditPage', String(newPage));
    setSearchParams(params);
  };

  return (
    <div>
      <FilterBar
        filters={[
          { key: 'search', label: 'Search', type: 'search', placeholder: 'Search by user...' },
          { key: 'action', label: 'Action', type: 'select', options: actionOptions },
        ]}
        values={filterValues}
        onChange={handleFilterChange}
        onReset={handleFilterReset}
      />

      <DataTable<AuditLogEntry>
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        rowKey="id"
        pagination={{
          page,
          pageSize: limit,
          total: data?.total ?? 0,
          onPageChange: handlePageChange,
        }}
        emptyState={<EmptyState title="No audit logs" description="No audit log entries found." />}
      />
    </div>
  );
}
