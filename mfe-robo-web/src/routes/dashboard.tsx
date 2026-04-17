import { useMemo, useState } from 'react';

import { Label, ListBox, Select, Tabs } from '@heroui/react';

import type { HoldingItem, ValuationPoint } from '@/types/holdings';

import { PieChart, PortfolioValueLineChart } from '@/components/common/charts';
import { CurrentHoldingsTable, MonthlyPortfolioTable } from '@/components/common/tables';

import { useMyAccounts } from '@/hooks/accounts/useAccountQueries';
import { useValuationHistory } from '@/hooks/accounts/useHoldingsQueries';
import { usePortfolio } from '@/hooks/profiles/usePortfolioQueries';

const ASSET_CLASS_COLORS: Record<string, string> = {
  equity: '#10b981',
  bond: '#f59e0b',
  commodity: '#3b82f6',
  cash: '#6b7280',
  Equity: '#10b981',
  'Fixed Income': '#f59e0b',
  Commodities: '#3b82f6',
  Cash: '#6b7280',
  'Real Estate': '#8b5cf6',
  Alternatives: '#ec4899',
};

function Skeleton({ className = '' }: Readonly<{ className?: string }>) {
  return <div className={`animate-pulse rounded bg-gray-200 ${className}`} />;
}

function StatCardSkeleton() {
  return (
    <div className="relative overflow-hidden rounded-xl bg-white border border-gray-100 shadow-sm p-4 md:p-5">
      <div className="absolute top-0 left-0 h-1 w-full bg-gray-200" />
      <Skeleton className="h-3 w-24 mb-2" />
      <Skeleton className="h-7 w-36 mb-1" />
      <Skeleton className="h-3 w-20" />
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  accent,
}: Readonly<{
  label: string;
  value: string;
  sub?: string;
  accent?: 'green' | 'blue' | 'amber';
}>) {
  const accentBar = {
    green: 'bg-emerald-500',
    blue: 'bg-blue-500',
    amber: 'bg-amber-500',
  }[accent ?? 'blue'];

  return (
    <div className="relative overflow-hidden rounded-xl bg-white border border-gray-100 shadow-sm p-4 md:p-5">
      <div className={`absolute top-0 left-0 h-1 w-full ${accentBar}`} />
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500 mb-1">{label}</p>
      <p className="text-xl md:text-2xl font-semibold text-gray-900 tabular-nums">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

function TableSkeleton({ rows = 5 }: Readonly<{ rows?: number }>) {
  const cols = ['a', 'b', 'c', 'd', 'e'];
  return (
    <div className="space-y-3 p-4">
      <div className="flex gap-4">
        {cols.map((col) => (
          <Skeleton key={`h-${col}`} className="h-4 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, i) => `row-${i}`).map((rowId) => (
        <div key={rowId} className="flex gap-4">
          {cols.map((col) => (
            <Skeleton key={`${rowId}-${col}`} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

function ChartSkeleton() {
  return (
    <div className="p-4 md:p-6">
      <Skeleton className="h-4 w-32 mb-4" />
      <Skeleton className="h-64 md:h-80 w-full" />
    </div>
  );
}

function PieChartSkeleton() {
  return (
    <div className="flex flex-col items-center justify-center p-4 md:p-6">
      <Skeleton className="h-48 w-48 md:h-64 md:w-64 rounded-full" />
      <div className="flex gap-4 mt-4">
        {['legend-a', 'legend-b', 'legend-c'].map((id) => (
          <Skeleton key={id} className="h-3 w-16" />
        ))}
      </div>
    </div>
  );
}

function HoldingsContent({
  isLoading,
  holdings,
  pieChartData,
}: Readonly<{
  isLoading: boolean;
  holdings?: HoldingItem[];
  pieChartData: { name: string; value: number; color: string }[];
}>) {
  if (isLoading) {
    return (
      <>
        <div className="rounded-xl bg-white border border-gray-100 shadow-sm">
          <PieChartSkeleton />
        </div>
        <div className="rounded-xl bg-white border border-gray-100 shadow-sm">
          <TableSkeleton rows={5} />
        </div>
      </>
    );
  }

  if ((holdings?.length ?? 0) === 0) {
    return (
      <div className="rounded-xl bg-white border border-gray-100 shadow-sm flex items-center justify-center p-12">
        <p className="text-gray-400">No holdings data available</p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-xl bg-white border border-gray-100 shadow-sm p-4 md:p-6">
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-4">
          Asset Allocation
        </h3>
        <PieChart data={pieChartData} />
      </div>
      <div className="rounded-xl bg-white border border-gray-100 shadow-sm p-4 md:p-6">
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-4">
          Holdings Detail
        </h3>
        <div className="overflow-x-auto">
          <CurrentHoldingsTable data={holdings!} />
        </div>
      </div>
    </>
  );
}

function ValuationContent({
  isLoading,
  valuationPoints,
  chartData,
  selectedAccount,
}: Readonly<{
  isLoading: boolean;
  valuationPoints?: ValuationPoint[];
  chartData: { date: string; value: number }[];
  selectedAccount: string;
}>) {
  if (isLoading) {
    return (
      <>
        <div className="rounded-xl bg-white border border-gray-100 shadow-sm">
          <ChartSkeleton />
        </div>
        <div className="rounded-xl bg-white border border-gray-100 shadow-sm">
          <TableSkeleton rows={6} />
        </div>
      </>
    );
  }

  if ((valuationPoints?.length ?? 0) === 0) {
    return (
      <div className="rounded-xl bg-white border border-gray-100 shadow-sm flex items-center justify-center p-12">
        <p className="text-gray-400">No valuation data available</p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-xl bg-white border border-gray-100 shadow-sm p-4 md:p-6">
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-4">
          Portfolio Performance
        </h3>
        <PortfolioValueLineChart data={chartData} selectedAccount={selectedAccount} />
      </div>
      <div className="rounded-xl bg-white border border-gray-100 shadow-sm p-4 md:p-6">
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-4">
          Monthly Breakdown
        </h3>
        <div className="overflow-x-auto">
          <MonthlyPortfolioTable data={valuationPoints!} accountId={selectedAccount} />
        </div>
      </div>
    </>
  );
}

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<'current' | 'monthly'>('current');
  const { data: accountsData, isLoading: isLoadingAccounts } = useMyAccounts();

  // Only show accounts that have a linked portfolio
  const accountOptions = useMemo(() => {
    const accounts = accountsData?.data || [];
    return accounts
      .filter((acc) => acc.portfolio !== null)
      .map((acc) => ({
        value: acc.id,
        label: acc.name ? `${acc.id} - ${acc.name}` : acc.id,
        portfolioId: acc.portfolio!.id,
      }));
  }, [accountsData]);

  const [selectedAccount, setSelectedAccount] = useState<string | null>(null);
  const effectiveAccount = selectedAccount ?? accountOptions[0]?.value ?? '';
  const effectivePortfolioId =
    accountOptions.find((o) => o.value === effectiveAccount)?.portfolioId ?? null;

  // Fetch portfolio details for the selected account's portfolio
  const { data: portfolio, isLoading: isLoadingPortfolio } = usePortfolio(effectivePortfolioId);

  // Fetch valuation history from account_holdings/balances
  const { data: valuationData, isLoading: isLoadingValuation } =
    useValuationHistory(effectiveAccount);

  // Map portfolio details to HoldingItem format for the holdings table
  const holdings = useMemo<HoldingItem[]>(() => {
    if (!portfolio?.details || portfolio.details.length === 0) return [];

    return portfolio.details
      .filter((d) => (d.weightage ?? 0) > 0)
      .map((d) => ({
        instrumentId: d.instrumentId ?? '',
        instrumentName: d.name ?? '',
        instrumentSymbol: d.name ?? '',
        assetClass: d.assetClass ?? '',
        market: d.market ?? '',
        quantity: 0,
        averageCost: 0,
        costBasis: 0,
        latestPrice: null,
        marketValue: null,
        unrealizedPL: null,
        unrealizedPLPercent: null,
        currency: 'SGD',
        weight: (d.weightage ?? 0) * 100,
      }));
  }, [portfolio]);

  const pieChartData = useMemo(() => {
    if (holdings.length === 0) return [];

    const byClass = new Map<string, number>();
    for (const h of holdings) {
      const current = byClass.get(h.assetClass) ?? 0;
      byClass.set(h.assetClass, current + (h.weight ?? 0));
    }

    return Array.from(byClass.entries()).map(([name, value]) => ({
      name,
      value,
      color: ASSET_CLASS_COLORS[name] ?? '#94a3b8',
    }));
  }, [holdings]);

  const chartData = useMemo(() => {
    const points = valuationData?.data || [];
    return points.map((p) => ({
      date: new Date(p.date).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
      value: p.totalValue,
    }));
  }, [valuationData]);

  const topAllocation = useMemo(() => {
    if (pieChartData.length === 0) return null;
    return pieChartData.reduce((max, d) => (d.value > max.value ? d : max), pieChartData[0]);
  }, [pieChartData]);

  const latestNav = useMemo(() => {
    if (chartData.length === 0) return null;
    return chartData[chartData.length - 1];
  }, [chartData]);

  const holdingsCount = holdings.length;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Portfolio Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            Overview of your investment holdings and performance
          </p>
        </div>
        {isLoadingAccounts ? (
          <Skeleton className="h-10 w-full sm:w-64" />
        ) : (
          <Select
            value={effectiveAccount}
            onChange={(key) => setSelectedAccount(key as string)}
            placeholder="Select account"
            className="w-full sm:w-64"
          >
            <Label>Account</Label>
            <Select.Trigger>
              <Select.Value />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {accountOptions.map((option) => (
                  <ListBox.Item key={option.value} id={option.value} textValue={option.label}>
                    {option.label}
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {isLoadingPortfolio ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <StatCard
              label="Total Instruments"
              value={`${holdingsCount}`}
              sub={`${holdingsCount} instrument${holdingsCount !== 1 ? 's' : ''} in portfolio`}
              accent="green"
            />
            <StatCard
              label="Top Allocation"
              value={topAllocation ? topAllocation.name : '\u2014'}
              sub={topAllocation ? `${topAllocation.value.toFixed(1)}% of portfolio` : undefined}
              accent="blue"
            />
            <StatCard
              label="Latest NAV"
              value={
                latestNav
                  ? `SGD ${latestNav.value.toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : '\u2014'
              }
              sub={latestNav?.date ?? undefined}
              accent="amber"
            />
          </>
        )}
      </div>

      <Tabs
        selectedKey={activeTab}
        onSelectionChange={(key) => setActiveTab(key as 'current' | 'monthly')}
      >
        <Tabs.ListContainer>
          <Tabs.List aria-label="Dashboard views">
            <Tabs.Tab id="current">
              Current Holdings
              <Tabs.Indicator />
            </Tabs.Tab>
            <Tabs.Tab id="monthly">
              Monthly Valuation
              <Tabs.Indicator />
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>

      <div className={activeTab === 'current' ? 'space-y-6' : 'hidden'}>
        <HoldingsContent
          isLoading={isLoadingPortfolio}
          holdings={holdings}
          pieChartData={pieChartData}
        />
      </div>

      <div className={activeTab === 'monthly' ? 'space-y-6' : 'hidden'}>
        <ValuationContent
          isLoading={isLoadingValuation}
          valuationPoints={valuationData?.data}
          chartData={chartData}
          selectedAccount={effectiveAccount}
        />
      </div>
    </div>
  );
}
