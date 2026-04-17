import { useMemo } from 'react';

import type { Portfolio } from '@/apis/portfolio';
import {
  RISK_CHIP_COLOR,
  RISK_LABEL,
  STATUS_CHIP_COLOR,
  STATUS_LABEL,
} from '@/constants/portfolio';
import { Card, Chip } from '@heroui/react';
import { useNavigate } from 'react-router';

import PendingConfirmationBanner from '@/components/common/PendingConfirmationBanner';

import { useMyPortfolios } from '@/hooks/profiles/usePortfolioQueries';

interface PortfolioRow {
  portfolioId: string;
  accountNumber: string;
  goalName: string;
  portfolioValue: number;
  riskProfileType: string;
  riskLevel?: string;
  portfolio: Portfolio;
}

export default function PortfolioStrategyPage() {
  const { data: portfoliosData, isLoading } = useMyPortfolios();
  const navigate = useNavigate();

  const portfolioRows = useMemo<PortfolioRow[]>(() => {
    const portfolios = portfoliosData?.data || [];
    return portfolios.map((portfolio) => ({
      portfolioId: portfolio.id,
      accountNumber: portfolio.id.substring(0, 15),
      goalName: RISK_LABEL[portfolio.riskLevel || ''] || 'Portfolio Strategy',
      portfolioValue: 0,
      riskProfileType: portfolio.riskLevel || 'N/A',
      riskLevel: portfolio.riskLevel,
      portfolio: portfolio,
    }));
  }, [portfoliosData]);

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-center h-64">
          <p className="text-foreground/50">Loading portfolio strategy...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <PendingConfirmationBanner />

      <div>
        <h2 className="text-xl font-bold">Portfolio Strategy</h2>
        <p className="text-sm text-foreground/50 mt-1">
          View your portfolio instrument allocations
        </p>
      </div>

      {portfolioRows.length === 0 ? (
        <Card>
          <Card.Content className="py-12 text-center">
            <p className="text-foreground/50 mb-2">
              You have not completed a portfolio strategy questionnaire yet.
            </p>
            <p className="text-foreground/30 text-sm">Please create a portfolio strategy first.</p>
          </Card.Content>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {portfolioRows.map((row) => {
            return (
              <Card
                key={row.portfolioId}
                className="cursor-pointer transition-all hover:shadow-md hover:ring-2 hover:ring-accent/50"
                onClick={() => navigate(`/objective/portfolio-strategy/${row.portfolioId}`)}
              >
                <Card.Content className="p-5 space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-foreground/40">Account</p>
                      <p className="font-semibold text-sm">{row.accountNumber}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Chip
                        size="sm"
                        color={STATUS_CHIP_COLOR[row.portfolio.status] ?? 'default'}
                        variant="soft"
                      >
                        {STATUS_LABEL[row.portfolio.status] ?? row.portfolio.status}
                      </Chip>
                      <Chip
                        size="sm"
                        color={RISK_CHIP_COLOR[row.riskLevel ?? ''] ?? 'default'}
                        variant="soft"
                      >
                        {RISK_LABEL[row.riskLevel ?? ''] ?? row.riskLevel ?? 'N/A'}
                      </Chip>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-foreground/40">Goal</p>
                      <p className="text-sm font-medium">{row.goalName}</p>
                    </div>
                    {row.portfolio.isPrimary && (
                      <Chip size="sm" color="accent" variant="soft">
                        Primary
                      </Chip>
                    )}
                  </div>
                </Card.Content>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
