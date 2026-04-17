import { useState } from 'react';

import { Download, Wallet } from 'lucide-react';
import { useNavigate } from 'react-router';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { FilterBar } from '../../../core/components/FilterBar';
import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { PageHeader } from '../../../core/components/PageHeader';
import { requestStatusOptions } from '../../../core/constants/statusColors';
import { useListPageParams } from '../../../core/hooks/useListPageParams';
import {
  renderAmount,
  renderDate,
  renderOptionalText,
  renderStatusBadge,
} from '../../../core/utils/columnRenderers';
import { ExportReportModal } from '../components/ExportReportModal';
import { WithdrawalApprovalBar } from '../components/WithdrawalApprovalBar';
import {
  useApproveWithdrawalRequest,
  useRejectWithdrawalRequest,
  useWithdrawalRequests,
} from '../hooks/useWithdrawalRequests';
import type { WithdrawRequest } from '../types/withdrawal-request.types';

const columns: Column<WithdrawRequest>[] = [
  { key: 'requesterName', label: 'Client', render: renderOptionalText },
  {
    key: 'accountId',
    label: 'Account',
    render: (value) => ((value as string) ?? '-').slice(0, 8) + '...',
  },
  { key: 'amount', label: 'Amount', render: renderAmount },
  { key: 'status', label: 'Status', render: renderStatusBadge },
  { key: 'requestDate', label: 'Date', render: renderDate },
];

export default function WithdrawalListPage() {
  const navigate = useNavigate();
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [isExportOpen, setIsExportOpen] = useState(false);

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

  const { data, isLoading } = useWithdrawalRequests({
    page,
    limit,
    status: (filterValues.status as WithdrawRequest['status']) || undefined,
    sortBy: sortBy !== 'requestDate' ? sortBy : undefined,
    sortOrder: (sortOrder.toUpperCase() as 'ASC' | 'DESC') ?? undefined,
  });

  const approveMutation = useApproveWithdrawalRequest();
  const rejectMutation = useRejectWithdrawalRequest();

  const handleBulkApprove = (notes?: string) => {
    const ids = Array.from(selectedRows);
    Promise.all(
      ids.map((id) =>
        approveMutation.mutateAsync({ id, data: notes ? { approvalNotes: notes } : undefined }),
      ),
    ).then(() => setSelectedRows(new Set()));
  };

  const handleBulkReject = (reason: string) => {
    const ids = Array.from(selectedRows);
    Promise.all(
      ids.map((id) => rejectMutation.mutateAsync({ id, data: { rejectionReason: reason } })),
    ).then(() => setSelectedRows(new Set()));
  };

  const handleExport = ({ fromDate, toDate }: { fromDate: string; toDate: string }) => {
    const params = new URLSearchParams({ fromDate, toDate });
    const exportUrl = `${window.location.origin}/api/v1/withdraw-requests/export?${params.toString()}`;
    window.open(exportUrl, '_blank');
    setIsExportOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Withdrawal Requests"
        description="Review and manage withdrawal requests"
        actions={
          <PermissionGate permission="withdraw-requests:read">
            <Button
              variant="ghost"
              startContent={<Download size={16} />}
              onPress={() => setIsExportOpen(true)}
            >
              Export
            </Button>
          </PermissionGate>
        }
      />

      <FilterBar
        filters={[
          {
            key: 'search',
            label: 'Search',
            type: 'search',
            placeholder: 'Search withdrawal requests...',
          },
          { key: 'status', label: 'Status', type: 'select', options: requestStatusOptions },
        ]}
        values={filterValues}
        onChange={handleFilterChange}
        onReset={handleFilterReset}
      />

      <DataTable<WithdrawRequest>
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        rowKey="id"
        selectable
        selectedRows={selectedRows}
        onSelectionChange={setSelectedRows}
        onRowClick={(row) => navigate(`/withdrawal-requests/${row.id}`)}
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
          <WithdrawalApprovalBar
            selectedCount={selectedRows.size}
            onApprove={handleBulkApprove}
            onReject={handleBulkReject}
            isLoading={approveMutation.isPending || rejectMutation.isPending}
          />
        }
        emptyState={
          <EmptyState
            icon={<Wallet />}
            title="No withdrawal requests found"
            description="Withdrawal requests will appear here."
          />
        }
      />

      <ExportReportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        onExport={handleExport}
      />
    </div>
  );
}
