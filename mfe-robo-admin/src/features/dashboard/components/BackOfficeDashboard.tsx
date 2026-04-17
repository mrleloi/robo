import { ClipboardList, Hourglass, Wallet } from 'lucide-react';

import { usePendingData } from '../hooks/useDashboard';
import {
  formatFundingItems,
  formatPortfolioItems,
  formatWithdrawalItems,
  getPendingTotal,
} from '../utils/formatPendingItems';
import { PendingRequestTabs } from './PendingRequestTabs';
import { StatCard } from './StatCard';

export function BackOfficeDashboard() {
  const {
    pendingPortfolio,
    pendingWithdrawals,
    pendingFunding,
    portfolioLoading,
    withdrawalsLoading,
    fundingLoading,
  } = usePendingData();

  const portfolioItems = formatPortfolioItems(pendingPortfolio);
  const withdrawalItems = formatWithdrawalItems(pendingWithdrawals);
  const fundingItems = formatFundingItems(pendingFunding);

  const portfolioTotal = getPendingTotal(pendingPortfolio);
  const withdrawalTotal = getPendingTotal(pendingWithdrawals);
  const fundingTotal = getPendingTotal(pendingFunding);
  const totalPending = portfolioTotal + withdrawalTotal + fundingTotal;

  const anyLoading = portfolioLoading || withdrawalsLoading || fundingLoading;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Portfolio Pending"
          value={portfolioTotal}
          icon={<ClipboardList size={20} />}
          color="warning"
          description="Portfolio requests to review"
          isLoading={portfolioLoading}
        />
        <StatCard
          title="Withdrawal Pending"
          value={withdrawalTotal}
          icon={<Wallet size={20} />}
          color="warning"
          description="Withdrawal requests to review"
          isLoading={withdrawalsLoading}
        />
        <StatCard
          title="Total Pending"
          value={totalPending}
          icon={<Hourglass size={20} />}
          color="danger"
          description="All pending items"
          isLoading={anyLoading}
        />
      </div>

      <PendingRequestTabs
        title="My Queue"
        portfolioItems={portfolioItems}
        withdrawalItems={withdrawalItems}
        fundingItems={fundingItems}
        portfolioTotal={portfolioTotal}
        withdrawalTotal={withdrawalTotal}
        fundingTotal={fundingTotal}
        portfolioLoading={portfolioLoading}
        withdrawalsLoading={withdrawalsLoading}
        fundingLoading={fundingLoading}
      />
    </div>
  );
}
