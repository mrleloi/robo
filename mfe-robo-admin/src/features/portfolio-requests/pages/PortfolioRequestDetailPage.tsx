import { Card, CardContent, CardHeader, Chip } from '@heroui/react';
import { ArrowRight } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';

import { DetailField } from '../../../core/components/DetailField';
import { DetailPageShell } from '../../../core/components/DetailPageShell';
import { requestStatusColorMap, riskLevelColorMap } from '../../../core/constants/statusColors';
import { RISK_LABEL } from '../../../core/utils/columnRenderers';
import { ApprovalActions } from '../components/ApprovalActions';
import { RequestStatusTimeline } from '../components/RequestStatusTimeline';
import {
  useApprovePortfolioRequest,
  useConfirmPortfolioRequest,
  usePortfolioRequest,
  useRejectPortfolioRequest,
} from '../hooks/usePortfolioRequests';

export default function PortfolioRequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: request, isLoading } = usePortfolioRequest(id!);

  const approveMutation = useApprovePortfolioRequest();
  const rejectMutation = useRejectPortfolioRequest();
  const confirmMutation = useConfirmPortfolioRequest();
  const isActionLoading =
    approveMutation.isPending || rejectMutation.isPending || confirmMutation.isPending;

  const details = request?.details;

  return (
    <DetailPageShell
      isLoading={isLoading}
      notFound={!request}
      title="Portfolio Request"
      backLabel="Portfolio Requests"
      backPath="/portfolio-requests"
      detailLabel={request ? `Request #${request.id.slice(0, 8)}` : undefined}
      notFoundMessage="The portfolio request could not be found."
      actions={
        request ? (
          <ApprovalActions
            status={request.status}
            onApprove={(notes) =>
              approveMutation.mutate(
                { id: request.id, data: notes ? { approvalNotes: notes } : undefined },
                {
                  onSuccess: () => {
                    navigate('/portfolio-requests');
                  },
                },
              )
            }
            onReject={(reason) =>
              rejectMutation.mutate(
                { id: request.id, data: { rejectionReason: reason } },
                {
                  onSuccess: () => {
                    navigate('/portfolio-requests');
                  },
                },
              )
            }
            onConfirm={() =>
              confirmMutation.mutate(request.id, {
                onSuccess: () => {
                  navigate('/portfolio-requests');
                },
              })
            }
            isLoading={isActionLoading}
          />
        ) : undefined
      }
    >
      {request && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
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
                  <DetailField label="Request Type">
                    {details?.requestType === 'change'
                      ? 'Portfolio Change'
                      : 'Portfolio Assignment'}
                  </DetailField>
                  <DetailField label="Initiated By">
                    {request.initiatorName ?? request.requesterId ?? '-'}
                  </DetailField>
                  <DetailField label="Created">
                    {new Date(request.createdAt).toLocaleString()}
                  </DetailField>
                  {request.approverName && (
                    <DetailField label="Approved By">{request.approverName}</DetailField>
                  )}
                  {request.approvedAt && (
                    <DetailField label="Approved At">
                      {new Date(request.approvedAt).toLocaleString()}
                    </DetailField>
                  )}
                  {details?.reason && (
                    <DetailField label="Reason" className="md:col-span-2">
                      {details.reason}
                    </DetailField>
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

            {details && (
              <Card>
                <CardHeader>
                  <h3 className="text-lg font-semibold">Strategy Change</h3>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-center gap-6 py-4">
                    <div className="text-center space-y-2">
                      <p className="text-xs font-medium text-default-500 uppercase tracking-wide">
                        Current Strategy
                      </p>
                      {details.currentRiskLevel ? (
                        <Chip
                          color={riskLevelColorMap[details.currentRiskLevel] ?? 'default'}
                          variant="soft"
                          size="lg"
                        >
                          {RISK_LABEL[details.currentRiskLevel] ?? details.currentRiskLevel}
                        </Chip>
                      ) : (
                        <Chip variant="soft" size="lg" color="default">
                          None
                        </Chip>
                      )}
                    </div>

                    <ArrowRight className="w-6 h-6 text-default-400 shrink-0" />

                    <div className="text-center space-y-2">
                      <p className="text-xs font-medium text-default-500 uppercase tracking-wide">
                        New Strategy
                      </p>
                      <Chip
                        color={riskLevelColorMap[details.suggestedRiskLevel] ?? 'default'}
                        variant="soft"
                        size="lg"
                      >
                        {RISK_LABEL[details.suggestedRiskLevel] ?? details.suggestedRiskLevel}
                      </Chip>
                    </div>
                  </div>

                  {details.riskProfile?.isOverridden && (
                    <p className="text-xs text-default-400 text-center mt-2">
                      Strategy overridden by admin
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          <div>
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold">Status Timeline</h3>
              </CardHeader>
              <CardContent>
                <RequestStatusTimeline status={request.status} />
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </DetailPageShell>
  );
}
