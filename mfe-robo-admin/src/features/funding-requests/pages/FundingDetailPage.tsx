import { useState } from 'react';

import { Card, CardContent, CardHeader, Chip } from '@heroui/react';
import { Check, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { DetailField } from '../../../core/components/DetailField';
import { DetailPageShell } from '../../../core/components/DetailPageShell';
import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { RequestActionModal } from '../../../core/components/RequestActionModal';
import { requestStatusColorMap } from '../../../core/constants/statusColors';
import {
  useApproveFundingRequest,
  useFundingRequest,
  useRejectFundingRequest,
} from '../hooks/useFundingRequests';

const actionConfigs = {
  approve: {
    label: 'Approve Request',
    color: 'success' as const,
    prompt: 'Are you sure you want to approve this funding request?',
  },
  reject: {
    label: 'Reject Request',
    color: 'danger' as const,
    requiresText: true,
    textLabel: 'Reason (required)',
    prompt: 'Please provide a reason for rejection.',
  },
};

export default function FundingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: request, isLoading } = useFundingRequest(id!);
  const [activeAction, setActiveAction] = useState<string | null>(null);

  const approveMutation = useApproveFundingRequest();
  const rejectMutation = useRejectFundingRequest();
  const isActionLoading = approveMutation.isPending || rejectMutation.isPending;

  const handleSubmitAction = (action: string, remarks: string) => {
    if (!request) return;
    if (action === 'approve') {
      approveMutation.mutate(request.id, {
        onSuccess: () => {
          navigate('/funding-requests');
        },
      });
    } else if (action === 'reject') {
      rejectMutation.mutate(
        { id: request.id, data: { rejectionReason: remarks } },
        {
          onSuccess: () => {
            navigate('/funding-requests');
          },
        },
      );
    }
    setActiveAction(null);
  };

  return (
    <DetailPageShell
      isLoading={isLoading}
      notFound={!request}
      title="Funding Request"
      backLabel="Funding Requests"
      backPath="/funding-requests"
      detailLabel={request ? `Request #${request.id.slice(0, 8)}` : undefined}
      notFoundMessage="The funding request could not be found."
      actions={
        request?.status === 'pending_approval' ? (
          <div className="flex items-center gap-2">
            <PermissionGate permission="funding-requests:approve">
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
          </div>
        ) : undefined
      }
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
                    <DetailField label="Account">
                      {request.accountName ?? request.accountId}
                    </DetailField>
                    <DetailField label="Requester">
                      {request.requesterName ?? request.requesterId ?? '-'}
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
                    {request.attachmentName && (
                      <DetailField label="Attachment">{request.attachmentName}</DetailField>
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
                    <DetailField label="Funding Amount">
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
