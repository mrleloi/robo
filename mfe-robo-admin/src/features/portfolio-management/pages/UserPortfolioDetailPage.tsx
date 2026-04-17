import { useState } from 'react';

import { Card, CardContent, CardHeader } from '@heroui/react';
import { RefreshCw } from 'lucide-react';
import { useParams } from 'react-router';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { DetailField } from '../../../core/components/DetailField';
import { DetailPageShell } from '../../../core/components/DetailPageShell';
import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { renderRiskLevel } from '../../../core/utils/columnRenderers';
import { AllocationSection } from '../components/AllocationSection';
import { RequestChangeModal } from '../components/RequestChangeModal';
import { useUserPortfolio } from '../hooks/useUserPortfolios';

export default function UserPortfolioDetailPage() {
  const { id } = useParams();
  const { data: portfolio, isLoading } = useUserPortfolio(id!);

  const [isRequestChangeOpen, setIsRequestChangeOpen] = useState(false);

  return (
    <DetailPageShell
      isLoading={isLoading}
      notFound={!portfolio}
      title={portfolio?.name ?? 'User Portfolio'}
      backLabel="User Portfolios"
      backPath="/user-portfolios"
      detailLabel={portfolio ? (portfolio.name ?? portfolio.id) : undefined}
      notFoundMessage="The portfolio could not be found."
      actions={
        portfolio?.isPrimary ? (
          <div className="flex items-center gap-2">
            <PermissionGate permission="portfolios:update">
              <Button
                color="primary"
                variant="ghost"
                size="sm"
                startContent={<RefreshCw size={16} />}
                onPress={() => setIsRequestChangeOpen(true)}
              >
                Request Change
              </Button>
            </PermissionGate>
          </div>
        ) : undefined
      }
    >
      {portfolio && (
        <>
          <Card className="mb-6">
            <CardHeader className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Portfolio Information</h3>
              {renderRiskLevel(portfolio.riskLevel)}
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <DetailField label="Name">{portfolio.name ?? '-'}</DetailField>
                <DetailField label="Description">{portfolio.description ?? '-'}</DetailField>
                <DetailField label="Assigned User">{portfolio.userName ?? '-'}</DetailField>
                <DetailField label="Risk Level">{renderRiskLevel(portfolio.riskLevel)}</DetailField>
                {portfolio.status && <DetailField label="Status">{portfolio.status}</DetailField>}
                {portfolio.isPrimary !== undefined && (
                  <DetailField label="Primary">{portfolio.isPrimary ? 'Yes' : 'No'}</DetailField>
                )}
                <DetailField label="Created">
                  {new Date(portfolio.createdAt).toLocaleDateString()}
                </DetailField>
              </dl>
            </CardContent>
          </Card>

          <AllocationSection details={portfolio.details ?? []} />

          <RequestChangeModal
            isOpen={isRequestChangeOpen}
            onClose={() => setIsRequestChangeOpen(false)}
            portfolio={portfolio}
          />
        </>
      )}
    </DetailPageShell>
  );
}
