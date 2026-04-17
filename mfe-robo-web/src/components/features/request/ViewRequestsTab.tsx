import { useMemo, useState } from 'react';

import { Button, Chip } from '@heroui/react';

import type { FundingRequest } from '@/types/fundingRequest';
import type { PortfolioRequest } from '@/types/portfolioRequest';
import type { WithdrawRequest } from '@/types/withdrawRequest';

import ConfirmationDialog from '@/components/common/modals/ConfirmationDialog';

import {
  useConfirmPortfolioRequest,
  useDeclinePortfolioRequest,
} from '@/hooks/portfolioRequests/usePortfolioRequestQueries';

interface ViewRequestsTabProps {
  requests: WithdrawRequest[];
  fundingRequests?: FundingRequest[];
  portfolioRequests?: PortfolioRequest[];
  isLoading?: boolean;
}

interface UnifiedRequest {
  id: string;
  accountId: string;
  requestType: string;
  createdAt: Date | string;
  status: string;
  description: string;
  amount?: number;
}

const typeMap: Record<string, string> = {
  fund_deposit: 'Funding Notification',
  fund_withdrawal: 'Withdrawal Request',
  investment_redemption: 'Request to Liquidate Portfolio',
  request_cancellation: 'Request Cancellation',
  portfolio_assignment: 'Portfolio Assignment',
  portfolio_change: 'Portfolio Change',
};

const statusMap: Record<string, string> = {
  draft: 'Draft',
  pending_user_confirmation: 'Pending Confirmation',
  pending_approval: 'Pending Approval',
  approved: 'Approved',
  rejected: 'Rejected',
  processing: 'Processing',
  completed: 'Completed',
  cancelled: 'Cancelled',
  failed: 'Failed',
};

const statusChipColors: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'accent'> = {
  draft: 'default',
  pending_user_confirmation: 'warning',
  pending_approval: 'warning',
  approved: 'success',
  rejected: 'danger',
  cancelled: 'default',
  processing: 'accent',
  completed: 'success',
  failed: 'danger',
};

function getWithdrawDescription(r: WithdrawRequest): string {
  if (r.requestType === 'investment_redemption') {
    const type = r.redemptionType === 'full' ? 'Full' : 'Partial';
    return r.instrumentName ? `${type} Redemption — ${r.instrumentName}` : `${type} Redemption`;
  }
  if (r.requestType === 'request_cancellation') {
    return r.cancellationReason
      ? `Cancel request: ${r.cancellationReason}`
      : 'Cancel previous request';
  }
  // fund_withdrawal
  const amt = r.amount ? `${r.amount.toLocaleString()} ${r.currency ?? 'SGD'}` : '';
  return amt ? `Withdraw ${amt}` : 'Fund withdrawal';
}

function getFundingDescription(r: FundingRequest): string {
  const amt = r.amount ? `${r.amount.toLocaleString()} ${r.currency ?? 'SGD'}` : '';
  return amt ? `Deposit ${amt}` : 'Funding notification';
}

function getPortfolioDescription(r: PortfolioRequest): string {
  const d = r.details;
  if (!d) return typeMap[r.requestType] ?? r.requestType;

  if (r.requestType === 'portfolio_change') {
    const from = d.currentRiskLevel ?? 'N/A';
    const to = d.suggestedRiskLevel ?? 'N/A';
    return `Risk Level: ${capitalize(from)} → ${capitalize(to)}`;
  }
  // portfolio_assignment
  return d.suggestedRiskLevel
    ? `Assign risk level: ${capitalize(d.suggestedRiskLevel)}`
    : 'Portfolio assignment';
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

function formatDate(value: Date | string): string {
  if (!value) return '';
  return new Date(value as string).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function ViewRequestsTab({
  requests,
  fundingRequests = [],
  portfolioRequests = [],
  isLoading = false,
}: Readonly<ViewRequestsTabProps>) {
  const [confirmDialog, setConfirmDialog] = useState<{
    id: string;
    type: 'confirm' | 'decline';
  } | null>(null);

  const confirmMutation = useConfirmPortfolioRequest();
  const declineMutation = useDeclinePortfolioRequest();

  const handleConfirm = async () => {
    if (!confirmDialog) return;
    await confirmMutation.mutateAsync(confirmDialog.id);
    setConfirmDialog(null);
  };

  const handleDecline = async (reason?: string) => {
    if (!confirmDialog) return;
    await declineMutation.mutateAsync({ id: confirmDialog.id, reason });
    setConfirmDialog(null);
  };

  const sortedRequests: UnifiedRequest[] = useMemo(() => {
    const withdrawItems: UnifiedRequest[] = requests.map((r) => ({
      id: r.id,
      accountId: r.accountId,
      requestType: r.requestType,
      createdAt: r.createdAt,
      amount: r.amount,
      status: r.status,
      description: getWithdrawDescription(r),
    }));

    const fundingItems: UnifiedRequest[] = fundingRequests.map((r) => ({
      id: r.id,
      accountId: r.accountId,
      requestType: 'fund_deposit',
      createdAt: r.createdAt,
      amount: r.amount,
      status: r.status,
      description: getFundingDescription(r),
    }));

    const portfolioItems: UnifiedRequest[] = portfolioRequests.map((r) => ({
      id: r.id,
      accountId: r.accountId,
      requestType: r.requestType,
      createdAt: r.createdAt,
      status: r.status,
      description: getPortfolioDescription(r),
    }));

    return [...withdrawItems, ...fundingItems, ...portfolioItems].sort((a, b) => {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [requests, fundingRequests, portfolioRequests]);

  if (isLoading) {
    return (
      <div>
        <h2 className="text-xl font-semibold mb-6 text-left">Request History</h2>
        <div className="flex items-center justify-center h-64">
          <p className="text-foreground/50">Loading requests...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6 text-left">Request History</h2>
      {sortedRequests.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-foreground/50">No requests found</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {sortedRequests.map((req) => {
            const isActionable =
              req.status === 'pending_user_confirmation' &&
              (req.requestType === 'portfolio_change' ||
                req.requestType === 'portfolio_assignment');

            return (
              <div
                key={req.id}
                className="rounded-xl border border-border bg-surface p-4 transition-colors hover:bg-surface-secondary/50"
              >
                {/* Top row: type badge + status */}
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-muted uppercase tracking-wide">
                    {typeMap[req.requestType] || req.requestType.replace(/_/g, ' ')}
                  </span>
                  <Chip color={statusChipColors[req.status] ?? 'default'} variant="soft" size="sm">
                    {statusMap[req.status] ?? req.status.replace(/_/g, ' ')}
                  </Chip>
                </div>

                {/* Description */}
                <p className="text-sm font-medium text-foreground mb-3">{req.description}</p>

                {/* Metadata row */}
                <div className="flex items-center gap-4 text-xs text-muted">
                  <span>Account: {req.accountId}</span>
                  <span>{formatDate(req.createdAt)}</span>
                  {req.amount != null && (
                    <span className="font-medium text-foreground">
                      {req.amount.toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  )}
                </div>

                {/* Action buttons */}
                {isActionable && (
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
                    <Button
                      size="sm"
                      variant="primary"
                      onPress={() => setConfirmDialog({ id: req.id, type: 'confirm' })}
                    >
                      Confirm
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onPress={() => setConfirmDialog({ id: req.id, type: 'decline' })}
                    >
                      Decline
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmationDialog
        isOpen={confirmDialog?.type === 'confirm'}
        onClose={() => setConfirmDialog(null)}
        onConfirm={handleConfirm}
        title="Confirm Portfolio Change"
        message="Are you sure you want to confirm this portfolio change request?"
        confirmText="Confirm"
        variant="success"
        isLoading={confirmMutation.isPending}
      />

      <ConfirmationDialog
        isOpen={confirmDialog?.type === 'decline'}
        onClose={() => setConfirmDialog(null)}
        onConfirm={handleDecline}
        title="Decline Portfolio Change"
        message="Are you sure you want to decline this portfolio change request?"
        confirmText="Decline"
        variant="danger"
        showInput
        inputLabel="Reason (optional)"
        inputPlaceholder="Enter your reason for declining..."
        isLoading={declineMutation.isPending}
      />
    </div>
  );
}
