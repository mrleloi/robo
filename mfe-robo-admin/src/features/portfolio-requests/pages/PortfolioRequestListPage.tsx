import { Chip } from '@heroui/react';
import { ArrowRight, FileText } from 'lucide-react';
import { useNavigate } from 'react-router';

import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { FilterBar } from '../../../core/components/FilterBar';
import { PageHeader } from '../../../core/components/PageHeader';
import { riskLevelColorMap } from '../../../core/constants/statusColors';
import { useListPageParams } from '../../../core/hooks/useListPageParams';
import {
  renderDate,
  renderOptionalText,
  renderStatusBadge,
  RISK_LABEL,
} from '../../../core/utils/columnRenderers';
import { usePortfolioRequests } from '../hooks/usePortfolioRequests';
import type { PortfolioRequest, PortfolioRequestType } from '../types/portfolio-request.types';

function renderStrategyChange(_value: unknown, row: PortfolioRequest) {
  const { currentRiskLevel, suggestedRiskLevel } = row.details ?? {};
  if (!suggestedRiskLevel) return '-';

  return (
    <div className="flex items-center gap-1.5">
      {currentRiskLevel ? (
        <Chip color={riskLevelColorMap[currentRiskLevel] ?? 'default'} variant="soft" size="sm">
          {RISK_LABEL[currentRiskLevel] ?? currentRiskLevel}
        </Chip>
      ) : (
        <span className="text-default-400 text-xs">None</span>
      )}
      <ArrowRight className="w-3.5 h-3.5 text-default-400 shrink-0" />
      <Chip color={riskLevelColorMap[suggestedRiskLevel] ?? 'default'} variant="soft" size="sm">
        {RISK_LABEL[suggestedRiskLevel] ?? suggestedRiskLevel}
      </Chip>
    </div>
  );
}

const columns: Column<PortfolioRequest>[] = [
  { key: 'accountName', label: 'Account', render: renderOptionalText },
  {
    key: 'details',
    label: 'Strategy Change',
    render: renderStrategyChange as Column<PortfolioRequest>['render'],
  },
  { key: 'status', label: 'Status', render: renderStatusBadge },
  { key: 'initiatorName', label: 'Created By', render: renderOptionalText },
  { key: 'createdAt', label: 'Date', render: renderDate },
];

const statusOptions = [
  { label: 'All', value: '' },
  { label: 'Pending Confirmation', value: 'pending_user_confirmation' },
  { label: 'Pending Approval', value: 'pending_approval' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Processing', value: 'processing' },
  { label: 'Completed', value: 'completed' },
  { label: 'Cancelled', value: 'cancelled' },
];

const typeOptions = [
  { label: 'All', value: '' },
  { label: 'Admin Initiated', value: 'ADMIN_INITIATED' },
  { label: 'User Initiated', value: 'USER_INITIATED' },
  { label: 'Automatic', value: 'AUTOMATIC' },
];

export default function PortfolioRequestListPage() {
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
  } = useListPageParams({ filterKeys: ['status', 'requestType'] });

  const { data, isLoading } = usePortfolioRequests({
    page,
    limit,
    status: (filterValues.status as PortfolioRequest['status']) || undefined,
    requestType: (filterValues.requestType as PortfolioRequestType) || undefined,
    sortBy: sortBy !== 'createdAt' ? sortBy : undefined,
    sortOrder: (sortOrder.toUpperCase() as 'ASC' | 'DESC') ?? undefined,
  });

  return (
    <div>
      <PageHeader
        title="Portfolio Requests"
        description="Review and manage portfolio change requests"
      />

      <FilterBar
        filters={[
          { key: 'status', label: 'Status', type: 'select', options: statusOptions },
          { key: 'requestType', label: 'Type', type: 'select', options: typeOptions },
        ]}
        values={filterValues}
        onChange={handleFilterChange}
        onReset={handleFilterReset}
      />

      <DataTable<PortfolioRequest>
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        rowKey="id"
        onRowClick={(row) => navigate(`/portfolio-requests/${row.id}`)}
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
            icon={<FileText />}
            title="No portfolio requests found"
            description="Portfolio change requests will appear here."
          />
        }
      />
    </div>
  );
}
