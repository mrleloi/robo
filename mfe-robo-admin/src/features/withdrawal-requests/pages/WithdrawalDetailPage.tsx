import { useState } from 'react';

import { Card, CardContent, CardHeader, Chip } from '@heroui/react';
import { Check, Play, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { DetailField } from '../../../core/components/DetailField';
import { DetailPageShell } from '../../../core/components/DetailPageShell';
import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { RequestActionModal } from '../../../core/components/RequestActionModal';
import { requestStatusColorMap } from '../../../core/constants/statusColors';
import {
  useApproveWithdrawalRequest,
  useProcessWithdrawalRequest,
  useRejectWithdrawalRequest,
  useWithdrawalRequest,
} from '../hooks/useWithdrawalRequests';

const actionConfigs = {
  approve: {
    label: 'Approve Request',
    color: 'success' as const,
    textLabel: 'Notes (optional)',
    prompt: 'Are you sure you want to proceed?',
  },
  reject: {
    label: 'Reject Request',
    color: 'danger' as const,
    requiresText: true,
    textLabel: 'Reason (required)',
    prompt: 'Please provide a reason for rejection.',
  },
  process: {
    label: 'Process Request',
    color: 'primary' as const,
    prompt: 'Are you sure you want to proceed?',
  },
};

export default function WithdrawalDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: request, isLoading } = useWithdrawalRequest(id!);
  const [activeAction, setActiveAction] = useState<string | null>(null);

  const approveMutation = useApproveWithdrawalRequest();
  const rejectMutation = useRejectWithdrawalRequest();
  const processMutation = useProcessWithdrawalRequest();
  const isActionLoading =
    approveMutation.isPending || rejectMutation.isPending || processMutation.isPending;

  const handleSubmitAction = (action: string, remarks: string) => {
    if (!request) return;
    switch (action) {
      case 'approve':
        approveMutation.mutate(
          { id: request.id, data: remarks ? { approvalNotes: remarks } : undefined },
          {
            onSuccess: () => {
              navigate('/withdrawal-requests');
            },
          },
        );
        break;
      case 'reject':
        rejectMutation.mutate(
          { id: request.id, data: { rejectionReason: remarks } },
          {
            onSuccess: () => {
              navigate('/withdrawal-requests');
            },
          },
        );
        break;
      case 'process':
        processMutation.mutate(request.id, {
          onSuccess: () => {
            navigate('/withdrawal-requests');
          },
        });
        break;
    }
    setActiveAction(null);
  };

  const renderActions = () => {
    if (!request) return undefined;
    return (
      <div className="flex items-center gap-2">
        {request.status === 'pending_approval' && (
          <PermissionGate permission="withdraw-requests:approve">
            <Button
              color="success"
              variant="ghost"
              startContent={<Check size={16} />}
              onPress={() => setActiveAction('approve')}
              isDisabled={isActionLoading}
            >
              Approve
            </Button>
            <Button
              color="danger"
              variant="ghost"
              startContent={<X size={16} />}
              onPress={() => setActiveAction('reject')}
              isDisabled={isActionLoading}
            >
              Reject
            </Button>
          </PermissionGate>
        )}
        {request.status === 'approved' && (
          <PermissionGate permission="withdraw-requests:approve">
            <Button
              color="primary"
              variant="ghost"
              startContent={<Play size={16} />}
              onPress={() => setActiveAction('process')}
              isDisabled={isActionLoading}
            >
              Process
            </Button>
          </PermissionGate>
        )}
      </div>
    );
  };

  return (
    <DetailPageShell
      isLoading={isLoading}
      notFound={!request}
      title="Withdrawal Request"
      backLabel="Withdrawal Requests"
      backPath="/withdrawal-requests"
      detailLabel={request ? `Request #${request.id.slice(0, 8)}` : undefined}
      notFoundMessage="The withdrawal request could not be found."
      actions={renderActions()}
    >
      {request && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Request Information</h3>
                  <Chip
                    color={requestStatusColorMap[request.status] ?? 'default'}
                    variant="soft"
                    size="sm"
                  >
                    {request.statusDisplayName ?? request.status.replace(/_/g, ' ')}
                  </Chip>
                </CardHeader>
                <CardContent>
                  <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                    <DetailField label="Account">{request.accountId}</DetailField>
                    <DetailField label="Request Type">
                      {request.requestType.replace(/_/g, ' ')}
                    </DetailField>
                    <DetailField label="Requester">
                      {request.requesterName ?? String(request.requesterId)}
                    </DetailField>
                    <DetailField label="Request Date">
                      {new Date(request.requestDate).toLocaleString()}
                    </DetailField>
                    <DetailField label="Amount">
                      {request.amount
                        ? `${request.currency ?? ''} ${Number(request.amount).toLocaleString()}`
                        : '-'}
                    </DetailField>
                    {request.approverName && (
                      <DetailField label="Approved By">{request.approverName}</DetailField>
                    )}
                    {request.rejectionReason && (
                      <DetailField
                        label="Rejection Reason"
                        className="md:col-span-2"
                        valueClassName="text-danger"
                      >
                        {request.rejectionReason}
                      </DetailField>
                    )}
                  </dl>
                </CardContent>
              </Card>
            </div>

            <div>
              <Card>
                <CardHeader>
                  <h3 className="text-lg font-semibold">Account Balance</h3>
                </CardHeader>
                <CardContent>
                  <dl className="space-y-3">
                    <DetailField label="Currency">{request.currency ?? '-'}</DetailField>
                    <DetailField label="Requested Amount">
                      <span className="text-lg font-semibold">
                        {request.amount ? Number(request.amount).toLocaleString() : '-'}
                      </span>
                    </DetailField>
                  </dl>
                </CardContent>
              </Card>
            </div>
          </div>

          <RequestActionModal
            activeAction={activeAction}
            onClose={() => setActiveAction(null)}
            onSubmit={handleSubmitAction}
            isLoading={isActionLoading}
            actions={actionConfigs}
          />
        </>
      )}
    </DetailPageShell>
  );
}
