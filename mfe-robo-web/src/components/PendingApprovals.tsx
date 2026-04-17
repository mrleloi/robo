import { useState } from 'react';

import { useAuthStore } from '@/store/useAuthStore';
import { Alert, Button, Card, Chip } from '@heroui/react';

import type { PortfolioRequest } from '@/types/portfolioRequest';

import {
  useConfirmPortfolioRequest,
  useDeclinePortfolioRequest,
  usePendingConfirmations,
} from '@/hooks/portfolioRequests/usePortfolioRequestQueries';

const TR_ROLE = 'trading-representative';

const RISK_LABEL: Record<string, string> = {
  low: 'Conservative',
  medium: 'Moderate',
  high: 'Aggressive',
};

const RISK_CHIP_COLOR: Record<string, 'success' | 'warning' | 'danger'> = {
  low: 'success',
  medium: 'warning',
  high: 'danger',
};

export function PendingApprovals() {
  const { data: pendingData, isLoading } = usePendingConfirmations();
  const confirmMutation = useConfirmPortfolioRequest();
  const declineMutation = useDeclinePortfolioRequest();
  const [processingId, setProcessingId] = useState<string | null>(null);
  const user = useAuthStore((s) => s.user);
  const isTr = user?.role === TR_ROLE;

  const pendingRequests = pendingData?.data ?? [];

  if (isLoading || pendingRequests.length === 0) {
    return null;
  }

  const handleConfirm = async (request: PortfolioRequest) => {
    setProcessingId(request.id);
    try {
      await confirmMutation.mutateAsync(request.id);
    } finally {
      setProcessingId(null);
    }
  };

  const handleDecline = async (request: PortfolioRequest) => {
    setProcessingId(request.id);
    try {
      await declineMutation.mutateAsync({ id: request.id, reason: 'Declined by client' });
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <Card className="mb-6">
      <Card.Header className="px-6 py-4">
        <Card.Title className="text-lg font-bold">Pending Approvals</Card.Title>
        <Card.Description>
          Your trading representative has submitted requests that require your approval.
        </Card.Description>
      </Card.Header>
      <Card.Content className="px-6 pb-6">
        <div className="space-y-4">
          {pendingRequests.map((request) => {
            const riskLevel = request.details?.suggestedRiskLevel;
            const riskType = request.details?.riskProfile?.type;
            const isProcessing = processingId === request.id;
            const createdDate = new Date(request.createdAt).toLocaleDateString();
            const isStrategyChange = request.details?.requestType === 'change';
            const currentRiskLevel = request.details?.currentRiskLevel;

            return (
              <div
                key={request.id}
                className="border border-default rounded-lg p-4 flex flex-col md:flex-row md:items-center gap-4"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-sm">
                      {isStrategyChange ? 'Strategy Change Request' : 'Portfolio Strategy Request'}
                    </span>
                    {isStrategyChange && currentRiskLevel && (
                      <Chip
                        size="sm"
                        color={RISK_CHIP_COLOR[currentRiskLevel] ?? 'default'}
                        variant="soft"
                      >
                        {RISK_LABEL[currentRiskLevel] ?? currentRiskLevel}
                      </Chip>
                    )}
                    {isStrategyChange && <span className="text-foreground/40 text-xs">&rarr;</span>}
                    {riskLevel && (
                      <Chip
                        size="sm"
                        color={RISK_CHIP_COLOR[riskLevel] ?? 'default'}
                        variant="soft"
                      >
                        {RISK_LABEL[riskLevel] ?? riskType ?? riskLevel}
                      </Chip>
                    )}
                  </div>
                  <p className="text-xs text-foreground/50">
                    Submitted on {createdDate} &middot; Request #{request.id}
                  </p>
                </div>
                {isTr ? (
                  <Chip size="sm" variant="soft" color="warning">
                    Pending
                  </Chip>
                ) : (
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      isDisabled={isProcessing}
                      onPress={() => handleDecline(request)}
                    >
                      Decline
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      isDisabled={isProcessing}
                      onPress={() => handleConfirm(request)}
                    >
                      {isProcessing ? 'Processing...' : 'Approve'}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <Alert status="default" className="mt-4">
          <Alert.Content>
            <Alert.Description className="text-xs">
              Approving a request will apply the suggested changes to your portfolio.
            </Alert.Description>
          </Alert.Content>
        </Alert>
      </Card.Content>
    </Card>
  );
}
