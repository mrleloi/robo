import { useMemo } from 'react';

import type { Portfolio } from '@/apis/portfolio';
import { ROUTES } from '@/constants/routes';
import { Accordion, Button, Card, Chip } from '@heroui/react';
import { useNavigate } from 'react-router';

import { GoalRiskProfileForm } from '@/components/features/goal';
import { PendingApprovals } from '@/components/PendingApprovals';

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

const RISK_CHIP_COLOR: Record<string, 'success' | 'warning' | 'danger'> = {
  low: 'success',
  medium: 'warning',
  high: 'danger',
};

const RISK_LABEL: Record<string, string> = {
  low: 'Conservative',
  medium: 'Moderate',
  high: 'Aggressive',
};

export default function GoalPage() {
  const navigate = useNavigate();
  const { data: portfoliosData, isLoading } = useMyPortfolios();

  const portfolioRows = useMemo<PortfolioRow[]>(() => {
    const portfolios = portfoliosData?.data || [];
    return portfolios.map((portfolio) => ({
      portfolioId: portfolio.id,
      accountNumber: portfolio.id.substring(0, 15),
      goalName:
        portfolio.submission?.questionGoal === 'RISK_PROFILE' ? 'Portfolio Strategy' : 'N/A',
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
          <p className="text-foreground/50">Loading goals...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <PendingApprovals />
      <Card>
        <Card.Header className="px-6 py-4 flex flex-row items-center justify-between">
          <div>
            <Card.Title className="text-lg font-bold">Goals</Card.Title>
            <Card.Description>
              View your investment goals and submitted questionnaire answers
            </Card.Description>
          </div>
          {portfolioRows.length === 0 && (
            <Button
              variant="primary"
              size="sm"
              onPress={() => navigate(ROUTES.OBJECTIVE.CREATE_PROFILE)}
            >
              + Create Risk Profile
            </Button>
          )}
        </Card.Header>
        <Card.Content className="px-6 pb-6">
          {portfolioRows.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-foreground/50 mb-2">
                You have not created any investment goals yet.
              </p>
              <p className="text-foreground/30 text-sm mb-4">
                Please create a portfolio strategy first.
              </p>
              <Button variant="primary" onPress={() => navigate(ROUTES.OBJECTIVE.CREATE_PROFILE)}>
                + Create Risk Profile
              </Button>
            </div>
          ) : (
            <Accordion>
              {portfolioRows.map((row) => (
                <Accordion.Item key={row.portfolioId} id={row.portfolioId}>
                  <Accordion.Heading>
                    <Accordion.Trigger className="py-4">
                      <div className="flex flex-1 flex-col md:flex-row md:items-center gap-3 md:gap-6 text-left">
                        <div className="flex-1">
                          <p className="text-xs text-foreground/40">Account</p>
                          <p className="font-semibold text-sm">{row.accountNumber}</p>
                        </div>
                        <div>
                          <p className="text-xs text-foreground/40 mb-1">Risk Level</p>
                          <Chip
                            size="sm"
                            color={RISK_CHIP_COLOR[row.riskLevel ?? ''] ?? 'default'}
                            variant="soft"
                          >
                            {RISK_LABEL[row.riskLevel ?? ''] ?? row.riskLevel ?? 'N/A'}
                          </Chip>
                        </div>
                        <div>
                          <p className="text-xs text-foreground/40">Goal</p>
                          <p className="text-sm">{row.goalName}</p>
                        </div>
                      </div>
                      <Accordion.Indicator />
                    </Accordion.Trigger>
                  </Accordion.Heading>
                  <Accordion.Panel>
                    <Accordion.Body>
                      <GoalRiskProfileForm portfolio={row} onClose={() => {}} showHeader={false} />
                    </Accordion.Body>
                  </Accordion.Panel>
                </Accordion.Item>
              ))}
            </Accordion>
          )}
        </Card.Content>
      </Card>
    </div>
  );
}
