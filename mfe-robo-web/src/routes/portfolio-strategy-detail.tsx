import { useMemo, useState } from 'react';

import { RISK_CHIP_COLOR, RISK_LABEL, STATUS_LABEL } from '@/constants/portfolio';
import { getPortfolioData } from '@/data/portfolioData';
import { useClientStore } from '@/store/useClientStore';
import {
  portfolioDetailsToAssetAllocation,
  portfolioDetailsToEquityBreakdown,
  portfolioDetailsToTableData,
} from '@/utils/portfolioChartUtils';
import { Button, Card, Chip, toast } from '@heroui/react';
import { useNavigate, useParams } from 'react-router';

import { QUESTIONNAIRE_GOALS } from '@/types/riskProfile';

import { PortfolioCharts } from '@/components/features/goal';

import { usePortfolio, useUpdateStrategy } from '@/hooks/profiles/usePortfolioQueries';
import { useMySubmissions } from '@/hooks/profiles/useRiskProfileQueries';
import { useTrStrategyChangeRequest } from '@/hooks/tr/useTrStrategyChangeRequest';

const STRATEGY_OPTIONS = [
  { value: 'low' as const, label: 'Conservative', riskType: 'CONSERVATIVE' },
  { value: 'medium' as const, label: 'Moderate', riskType: 'BALANCED' },
  { value: 'high' as const, label: 'Aggressive', riskType: 'AGGRESSIVE' },
] as const;

// Maps risk profile type to maximum allowed strategy index
const RISK_TYPE_MAX_INDEX: Record<string, number> = {
  CONSERVATIVE: 0, // Can only select Conservative
  BALANCED: 1, // Can select Conservative, Moderate
  AGGRESSIVE: 2, // Can select all
};

function MiniDonut({
  equityPct,
  fixedIncomePct,
  size = 48,
}: Readonly<{
  equityPct: number;
  fixedIncomePct: number;
  size?: number;
}>) {
  const radius = (size - 6) / 2;
  const circumference = 2 * Math.PI * radius;
  const equityArc = (equityPct / 100) * circumference;
  const fixedIncomeArc = (fixedIncomePct / 100) * circumference;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      {/* Fixed Income arc */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="#424242"
        strokeWidth={5}
        strokeDasharray={`${fixedIncomeArc} ${circumference}`}
        strokeDashoffset={0}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      {/* Equity arc */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="#64B5F6"
        strokeWidth={5}
        strokeDasharray={`${equityArc} ${circumference}`}
        strokeDashoffset={-fixedIncomeArc}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

export default function PortfolioStrategyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: portfolio, isLoading } = usePortfolio(id ?? null);
  const updateStrategy = useUpdateStrategy();
  const trStrategyChange = useTrStrategyChangeRequest();
  const { data: submissions } = useMySubmissions(QUESTIONNAIRE_GOALS.RISK_PROFILE, 1, 1);
  const selectedClient = useClientStore((s) => s.selectedClient);
  const isTrMode = !!selectedClient;

  const [selectedStrategy, setSelectedStrategy] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);

  // Extract risk profile from latest submission
  const riskProfile = submissions?.[0]?.riskProfile ?? null;
  const riskProfileType = riskProfile?.type?.toUpperCase() ?? '';
  const maxAllowedIndex = RISK_TYPE_MAX_INDEX[riskProfileType] ?? 2;

  const portfolioData = useMemo(() => {
    if (!portfolio) return null;
    const details = portfolio.details || [];
    const hasRealData = details.length > 0;

    if (hasRealData) {
      const strategyName = RISK_LABEL[portfolio.riskLevel || ''] || 'Portfolio';
      return {
        title: strategyName.toUpperCase(),
        description: '',
        assetAllocation: portfolioDetailsToAssetAllocation(details),
        equity: portfolioDetailsToEquityBreakdown(details),
        table: portfolioDetailsToTableData(details),
      };
    }

    return getPortfolioData(portfolio.riskLevel || 'moderate');
  }, [portfolio]);

  const handleSelectStrategy = (riskLevel: string) => {
    if (riskLevel === portfolio?.riskLevel) return;
    setSelectedStrategy(riskLevel);
    setShowConfirm(true);
  };

  const handleConfirm = () => {
    if (!selectedStrategy || !id) return;

    const onSuccess = () => {
      setShowConfirm(false);
      setSelectedStrategy(null);
      toast.success('Investment strategy updated successfully');
    };

    if (isTrMode) {
      trStrategyChange.mutate(
        {
          targetUserId: selectedClient.userId,
          currentPortfolioId: id,
          newRiskLevel: selectedStrategy as 'high' | 'medium' | 'low',
        },
        { onSuccess },
      );
    } else {
      updateStrategy.mutate(selectedStrategy as 'high' | 'medium' | 'low', {
        onSuccess,
      });
    }
  };

  const isUpdating = isTrMode ? trStrategyChange.isPending : updateStrategy.isPending;

  let confirmButtonLabel = 'Confirm';
  if (isUpdating) confirmButtonLabel = isTrMode ? 'Submitting...' : 'Updating...';
  else if (isTrMode) confirmButtonLabel = 'Submit Request';

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-center h-64">
          <p className="text-foreground/50">Loading portfolio details...</p>
        </div>
      </div>
    );
  }

  if (!portfolio) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-center h-64">
          <p className="text-foreground/50">Portfolio not found.</p>
        </div>
      </div>
    );
  }

  const accountNumber = portfolio.id.substring(0, 15);
  const selectedStrategyData = selectedStrategy ? getPortfolioData(selectedStrategy) : null;
  const selectedLabel = selectedStrategy ? RISK_LABEL[selectedStrategy] : '';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header with Back */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onPress={() => navigate(-1)}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Back
        </Button>
        {portfolioData && (
          <Button
            variant="outline"
            size="sm"
            onPress={() => {
              const riskLabel =
                RISK_LABEL[portfolio.riskLevel ?? ''] ?? portfolio.riskLevel ?? 'N/A';
              const statusLabel = STATUS_LABEL[portfolio.status] ?? portfolio.status;
              const details = portfolio.details || [];
              const instrumentRows = details
                .filter((d) => d.weightage != null && d.weightage > 0)
                .sort((a, b) => (b.weightage ?? 0) - (a.weightage ?? 0));
              const lines = [
                `Portfolio Report`,
                `Account,${accountNumber}`,
                `Risk Level,${riskLabel}`,
                `Status,${statusLabel}`,
                `Primary,${portfolio.isPrimary ? 'Yes' : 'No'}`,
                ``,
                `Asset Class Allocations`,
                `#,Instrument,Asset Class,Allocation (%)`,
                ...portfolioData.table.map(
                  (row, i) => `${i + 1},${row.name},${row.assetClass},${row.allocation}`,
                ),
                ``,
                `Instrument Allocations`,
                `#,Instrument,Asset Class,Market,Weight (%)`,
                ...instrumentRows.map(
                  (d, i) =>
                    `${i + 1},"${(d.instrumentName ?? d.name ?? 'Unknown').replace(/"/g, '""')}",${d.assetClass ?? ''},${d.market ?? ''},${((d.weightage ?? 0) * 100).toFixed(2)}`,
                ),
              ];
              const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `portfolio-${accountNumber}.csv`;
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Download CSV
          </Button>
        )}
      </div>

      {/* Risk Profile Score */}
      {riskProfile && (
        <Card>
          <Card.Content className="px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground/60">
                  My Risk Profile Score:
                </span>
                <span className="text-lg font-bold">{riskProfile.score}</span>
                <Chip
                  size="sm"
                  color={
                    RISK_CHIP_COLOR[
                      STRATEGY_OPTIONS.find((o) => o.riskType === riskProfileType)?.value ?? ''
                    ] ?? 'default'
                  }
                  variant="soft"
                >
                  {riskProfile.name}
                </Chip>
              </div>
            </div>
            {riskProfile.description && (
              <p className="text-xs text-foreground/50 mt-1">{riskProfile.description}</p>
            )}
          </Card.Content>
        </Card>
      )}

      {/* Portfolio Info */}
      <Card>
        <Card.Header className="px-6 py-4">
          <div className="flex items-center justify-between w-full">
            <div>
              <Card.Title className="text-base font-bold">
                {accountNumber} &mdash; {portfolioData?.title}
              </Card.Title>
              <Card.Description>Instrument allocation breakdown</Card.Description>
            </div>
            <div className="flex items-center gap-1.5">
              <Chip
                size="sm"
                color={RISK_CHIP_COLOR[portfolio.riskLevel ?? ''] ?? 'default'}
                variant="soft"
              >
                {RISK_LABEL[portfolio.riskLevel ?? ''] ?? portfolio.riskLevel ?? 'N/A'}
              </Chip>
            </div>
          </div>
        </Card.Header>
        <Card.Content className="px-6 pb-6 space-y-6">
          {/* Charts */}
          {portfolioData && <PortfolioCharts portfolioData={portfolioData} />}

          {/* Allocation Table */}
          {portfolioData && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-foreground/10">
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-foreground/50">
                      #
                    </th>
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-foreground/50">
                      Instrument
                    </th>
                    <th className="px-3 py-2.5 text-left text-xs font-semibold text-foreground/50">
                      Asset Class
                    </th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold text-foreground/50">
                      Allocation (%)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {portfolioData.table.map((row, rowIdx) => (
                    <tr
                      key={row.name}
                      className="border-b border-foreground/5 hover:bg-foreground/[0.02] transition-colors"
                    >
                      <td className="px-3 py-2.5 text-foreground/40">{rowIdx + 1}</td>
                      <td className="px-3 py-2.5 font-medium">{row.name}</td>
                      <td className="px-3 py-2.5 text-foreground/60">{row.assetClass}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{row.allocation}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card.Content>
      </Card>

      {/* Non-primary portfolio info banner */}
      {portfolio.isPrimary === false && (
        <Card>
          <Card.Content className="px-6 py-4">
            <div className="flex items-start gap-2 text-sm text-foreground/60">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="shrink-0 mt-0.5"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              <span>
                This is not your primary portfolio. Strategy updates can only be made on your{' '}
                <strong>primary portfolio</strong>.
              </span>
            </div>
          </Card.Content>
        </Card>
      )}

      {/* Strategy Selection Cards */}
      {portfolio.isPrimary !== false && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground/70 px-1">
            Update Investment Strategy
          </h3>

          {STRATEGY_OPTIONS.map((option, index) => {
            const strategyData = getPortfolioData(option.label.toLowerCase());
            const equityEntry = strategyData.equity.find((e) => e.name === 'Equity');
            const fixedIncomeEntry = strategyData.equity.find((e) => e.name === 'Fixed Income');
            const equityPct = equityEntry?.value ?? 0;
            const fixedIncomePct = fixedIncomeEntry?.value ?? 0;

            const currentIndex = STRATEGY_OPTIONS.findIndex((o) => o.value === portfolio.riskLevel);
            const isCurrent = option.value === portfolio.riskLevel;
            const isAllowed = index <= maxAllowedIndex && index !== currentIndex;
            const isDisabled = isCurrent || !isAllowed;

            let cardStyle = 'border border-foreground/5 opacity-50';
            if (isCurrent) {
              cardStyle = 'border-2 border-accent/40 bg-accent/5';
            } else if (isAllowed) {
              cardStyle = 'border border-foreground/10 hover:border-accent/30 cursor-pointer';
            }

            return (
              <Card
                key={option.value}
                className={`transition-all ${cardStyle}`}
                onClick={() => !isDisabled && handleSelectStrategy(option.value)}
              >
                <Card.Content className="px-5 py-4">
                  <div className="flex items-start gap-4">
                    <MiniDonut equityPct={equityPct} fixedIncomePct={fixedIncomePct} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-sm">{option.label}</span>
                        <Chip
                          size="sm"
                          color={RISK_CHIP_COLOR[option.value] || 'default'}
                          variant="soft"
                        >
                          {option.label}
                        </Chip>
                      </div>
                      <div className="flex gap-4 text-xs text-foreground/60 mb-1.5">
                        <span>
                          <span className="inline-block w-2 h-2 rounded-full bg-[#64B5F6] mr-1 align-middle" />
                          Equity {equityPct.toFixed(1)}%
                        </span>
                        <span>
                          <span className="inline-block w-2 h-2 rounded-full bg-[#424242] mr-1 align-middle" />
                          Fixed Income {fixedIncomePct.toFixed(1)}%
                        </span>
                      </div>
                      <p className="text-xs text-foreground/40 line-clamp-2">
                        {strategyData.description}
                      </p>
                      {!isAllowed && (
                        <p className="text-xs text-danger mt-1.5">
                          This strategy exceeds your risk profile
                        </p>
                      )}
                    </div>
                  </div>
                </Card.Content>
              </Card>
            );
          })}

          {/* Risk alignment info */}
          {riskProfile && (
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-foreground/[0.03] text-xs text-foreground/50">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="shrink-0 mt-0.5"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              <span>
                Based on your risk profile score of <strong>{riskProfile.score}</strong>, you can
                select strategies up to{' '}
                <strong>{STRATEGY_OPTIONS[maxAllowedIndex]?.label ?? 'Conservative'}</strong> level.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <button
            type="button"
            className="absolute inset-0 bg-black/50 cursor-default"
            onClick={() => !isUpdating && setShowConfirm(false)}
            aria-label="Close dialog"
          />
          <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6 space-y-4">
            <h2 className="text-lg font-semibold">Confirm Strategy Change</h2>
            <p className="text-sm text-gray-600">
              {isTrMode ? (
                <>
                  You are requesting a strategy change for{' '}
                  <strong>{selectedClient.clientName}</strong> from{' '}
                  <strong>{RISK_LABEL[portfolio.riskLevel || '']}</strong> to{' '}
                  <strong>{selectedLabel}</strong>. The client will need to approve this change.
                </>
              ) : (
                <>
                  You are changing your investment strategy from{' '}
                  <strong>{RISK_LABEL[portfolio.riskLevel || '']}</strong> to{' '}
                  <strong>{selectedLabel}</strong>.
                </>
              )}
            </p>
            {selectedStrategyData && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50">
                <MiniDonut
                  equityPct={
                    selectedStrategyData.equity.find((e) => e.name === 'Equity')?.value ?? 0
                  }
                  fixedIncomePct={
                    selectedStrategyData.equity.find((e) => e.name === 'Fixed Income')?.value ?? 0
                  }
                  size={40}
                />
                <div className="text-xs text-gray-600">
                  <div>
                    Equity:{' '}
                    {selectedStrategyData.equity.find((e) => e.name === 'Equity')?.value.toFixed(1)}
                    %
                  </div>
                  <div>
                    Fixed Income:{' '}
                    {selectedStrategyData.equity
                      .find((e) => e.name === 'Fixed Income')
                      ?.value.toFixed(1)}
                    %
                  </div>
                </div>
              </div>
            )}
            {riskProfile && selectedStrategy && (
              <div className="flex items-start gap-2 p-2.5 rounded-lg bg-green-50 text-xs text-green-700">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="shrink-0 mt-0.5"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                <span>Your risk appetite is suitable for this strategy.</span>
              </div>
            )}
            <div className="flex gap-3 justify-end">
              <Button
                className="px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg hover:bg-gray-50"
                onPress={() => setShowConfirm(false)}
                isDisabled={isUpdating}
              >
                Cancel
              </Button>
              <Button
                className="px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent/90"
                onPress={handleConfirm}
                isDisabled={isUpdating}
              >
                {confirmButtonLabel}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
