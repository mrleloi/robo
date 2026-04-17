import { useQuery } from '@tanstack/react-query';

import { apiManager } from '../../../core/api/apiManager';
import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import type { ClientAccount } from '../types/client.types';

interface AccountsTabProps {
  readonly clientId: string;
}

function useClientAccounts(clientId: string) {
  return useQuery({
    queryKey: ['clients', clientId, 'accounts'],
    queryFn: () =>
      apiManager.get<{ accounts: ClientAccount[] }>(`/v1/clients/${clientId}/accounts`),
    enabled: !!clientId,
  });
}

const columns: Column<ClientAccount>[] = [
  { key: 'name', label: 'Account Name' },
  { key: 'accountGroupId', label: 'Account Group' },
  {
    key: 'status',
    label: 'Status',
    render: (value) => {
      const status = value as string;
      return (
        <span
          className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
            status === 'active' ? 'bg-success/10 text-success' : 'bg-default-100 text-default-500'
          }`}
        >
          {status}
        </span>
      );
    },
  },
];

export function AccountsTab({ clientId }: AccountsTabProps) {
  const { data, isLoading } = useClientAccounts(clientId);
  const accounts = data?.accounts ?? [];

  return (
    <DataTable<ClientAccount>
      columns={columns}
      data={accounts}
      isLoading={isLoading}
      rowKey="id"
      emptyState={
        <EmptyState title="No accounts" description="This client does not have any accounts yet." />
      }
    />
  );
}
