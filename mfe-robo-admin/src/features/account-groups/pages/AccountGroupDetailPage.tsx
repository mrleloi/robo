import { Card, CardContent, CardHeader, Chip } from '@heroui/react';
import { useParams } from 'react-router';

import { DataTable, type Column } from '../../../core/components/DataTable';
import { DetailField } from '../../../core/components/DetailField';
import { DetailPageShell } from '../../../core/components/DetailPageShell';
import { EmptyState } from '../../../core/components/EmptyState';
import { useAccountGroup, useAccountGroupMembers } from '../hooks/useAccountGroups';
import type { AccountGroupMember } from '../types/account-group.types';

const memberColumns: Column<AccountGroupMember>[] = [
  {
    key: 'name',
    label: 'Account Name',
    render: (value) => (value as string) ?? '-',
  },
  {
    key: 'status',
    label: 'Status',
    render: (value) => {
      const status = value as string;
      return (
        <Chip color={status === 'active' ? 'success' : 'default'} variant="soft" size="sm">
          {status}
        </Chip>
      );
    },
  },
  { key: 'clientId', label: 'Client ID' },
];

export default function AccountGroupDetailPage() {
  const { id } = useParams();
  const { data: group, isLoading } = useAccountGroup(id!);
  const { data: membersData, isLoading: isMembersLoading } = useAccountGroupMembers(id!);

  return (
    <DetailPageShell
      isLoading={isLoading}
      notFound={!group}
      title={group?.name ?? 'Account Group'}
      backLabel="Account Groups"
      backPath="/account-groups"
      detailLabel={group?.name}
      notFoundMessage="The account group could not be found."
    >
      {group && (
        <>
          <Card className="mb-6">
            <CardHeader>
              <h3 className="text-lg font-semibold">Group Information</h3>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <DetailField label="Name">{group.name}</DetailField>
                <DetailField label="Description">{group.description ?? '-'}</DetailField>
                <DetailField label="Created">
                  {new Date(group.createdAt).toLocaleDateString()}
                </DetailField>
                <DetailField label="Updated">
                  {new Date(group.updatedAt).toLocaleDateString()}
                </DetailField>
              </dl>
            </CardContent>
          </Card>

          <h3 className="text-lg font-semibold mb-4">Member Accounts</h3>
          <DataTable<AccountGroupMember>
            columns={memberColumns}
            data={membersData?.data ?? []}
            isLoading={isMembersLoading}
            rowKey="id"
            emptyState={
              <EmptyState
                title="No member accounts"
                description="No accounts have been assigned to this group yet."
              />
            }
          />
        </>
      )}
    </DetailPageShell>
  );
}
