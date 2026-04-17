import { useState } from 'react';

import { Banknote } from 'lucide-react';
import { useNavigate } from 'react-router';

import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { FilterBar } from '../../../core/components/FilterBar';
import { PageHeader } from '../../../core/components/PageHeader';
import { requestStatusOptions } from '../../../core/constants/statusColors';
import { useListPageParams } from '../../../core/hooks/useListPageParams';
import {
  renderAmount,
  renderDate,
  renderOptionalText,
  renderStatusBadge,
} from '../../../core/utils/columnRenderers';
import { FundingApprovalBar } from '../components/FundingApprovalBar';
import {
  useApproveFundingRequest,
  useFundingRequests,
  useRejectFundingRequest,
} from '../hooks/useFundingRequests';
import type { FundingRequest } from '../types/funding-request.types';

const columns: Column<FundingRequest>[] = [
  { key: 'requesterName', label: 'Client', render: renderOptionalText },
  {
    key: 'accountName',
    label: 'Account',
    render: (value, row) => (value as string) ?? row.accountId.slice(0, 8) + '...',
  },
  { key: 'amount', label: 'Amount', render: renderAmount },
  { key: 'status', label: 'Status', render: renderStatusBadge },
  { key: 'requestDate', label: 'Date', render: renderDate },
];

export default function FundingListPage() {
  const navigate = useNavigate();
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());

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
    filterKeys: ['search', 'status'],
    defaultSortBy: 'requestDate',
  });

  const { data, isLoading } = useFundingRequests({
    page,
    limit,
    status: (filterValues.status as FundingRequest['status']) || undefined,
    sortBy: sortBy !== 'requestDate' ? sortBy : undefined,
    sortOrder: (sortOrder.toUpperCase() as 'ASC' | 'DESC') ?? undefined,
  });

  const approveMutation = useApproveFundingRequest();
  const rejectMutation = useRejectFundingRequest();

  const handleBulkApprove = () => {
    const ids = Array.from(selectedRows);
    Promise.all(ids.map((id) => approveMutation.mutateAsync(id))).then(() =>
      setSelectedRows(new Set()),
    );
  };

  const handleBulkReject = (reason: string) => {
    const ids = Array.from(selectedRows);
    Promise.all(
      ids.map((id) => rejectMutation.mutateAsync({ id, data: { rejectionReason: reason } })),
    ).then(() => setSelectedRows(new Set()));
  };

  return (
    <div>
      <PageHeader title="Funding Requests" description="Review and manage funding requests" />

      <FilterBar
        filters={[
          {
            key: 'search',
            label: 'Search',
            type: 'search',
            placeholder: 'Search funding requests...',
          },
          { key: 'status', label: 'Status', type: 'select', options: requestStatusOptions },
        ]}
        values={filterValues}
        onChange={handleFilterChange}
        onReset={handleFilterReset}
      />

      <DataTable<FundingRequest>
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        rowKey="id"
        selectable
        selectedRows={selectedRows}
        onSelectionChange={setSelectedRows}
        onRowClick={(row) => navigate(`/funding-requests/${row.id}`)}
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
        bulkActions={
          <FundingApprovalBar
            selectedCount={selectedRows.size}
            onApprove={handleBulkApprove}
            onReject={handleBulkReject}
            isLoading={approveMutation.isPending || rejectMutation.isPending}
          />
        }
        emptyState={
          <EmptyState
            icon={<Banknote />}
            title="No funding requests found"
            description="Funding requests will appear here."
          />
        }
      />
    </div>
  );
}
