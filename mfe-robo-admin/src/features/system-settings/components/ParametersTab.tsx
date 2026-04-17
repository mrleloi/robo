import { useState } from 'react';

import { Chip } from '@heroui/react';

import { useHasPermission } from '../../../core/auth/hooks/useHasPermission';
import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { useParameters } from '../hooks/useSettings';
import type { SystemParameter } from '../types/settings.types';
import { ParameterEditModal } from './ParameterEditModal';

export function ParametersTab() {
  const { data: parameters = [], isLoading } = useParameters();
  const [editingParam, setEditingParam] = useState<SystemParameter | null>(null);
  const canUpdate = useHasPermission('settings:update');

  const columns: Column<SystemParameter>[] = [
    {
      key: 'key',
      label: 'Key',
      render: (value) => <span className="font-mono text-sm">{value as string}</span>,
    },
    {
      key: 'value',
      label: 'Value',
      render: (value) => <span className="text-sm max-w-xs truncate block">{value as string}</span>,
    },
    {
      key: 'description',
      label: 'Description',
      render: (value) => (
        <span className="text-sm text-default-500">{(value as string) ?? '-'}</span>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (value) => (
        <Chip variant="soft" size="sm">
          {value as string}
        </Chip>
      ),
    },
    {
      key: 'updatedAt',
      label: 'Updated',
      render: (value) => (
        <span className="text-sm text-default-400">
          {new Date(value as string).toLocaleDateString()}
        </span>
      ),
    },
  ];

  return (
    <div>
      <DataTable<SystemParameter>
        columns={columns}
        data={parameters}
        isLoading={isLoading}
        rowKey="id"
        onRowClick={canUpdate ? (row) => setEditingParam(row) : undefined}
        emptyState={
          <EmptyState title="No parameters" description="No system parameters configured." />
        }
      />

      {canUpdate && (
        <ParameterEditModal
          isOpen={!!editingParam}
          onClose={() => setEditingParam(null)}
          parameter={editingParam}
        />
      )}
    </div>
  );
}
