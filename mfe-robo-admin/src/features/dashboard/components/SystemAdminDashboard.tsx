import { ClipboardList, Landmark, UserCheck, Users } from 'lucide-react';

import {
  useClientCount,
  useHoldingsCount,
  usePendingData,
  useUserCount,
} from '../hooks/useDashboard';
import {
  formatFundingItems,
  formatPortfolioItems,
  formatWithdrawalItems,
  getPendingTotal,
} from '../utils/formatPendingItems';
import { PendingRequestTabs } from './PendingRequestTabs';
import { StatCard } from './StatCard';

export function SystemAdminDashboard() {
  const { data: userCount = 0, isLoading: usersLoading } = useUserCount();
  const { data: clientCount = 0, isLoading: clientsLoading } = useClientCount();
  const { data: holdingsCount = 0, isLoading: holdingsLoading } = useHoldingsCount();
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

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Users"
          value={userCount}
          icon={<Users size={20} />}
          color="primary"
          description="Active system users"
          isLoading={usersLoading}
        />
        <StatCard
          title="Total Clients"
          value={clientCount.toLocaleString()}
          icon={<UserCheck size={20} />}
          color="success"
          description="Registered clients"
          isLoading={clientsLoading}
        />
        <StatCard
          title="Total Holdings"
          value={holdingsCount.toLocaleString()}
          icon={<Landmark size={20} />}
          color="primary"
          description="Investment holdings"
          isLoading={holdingsLoading}
        />
        <StatCard
          title="Pending Requests"
          value={totalPending}
          icon={<ClipboardList size={20} />}
          color="warning"
          description="Awaiting action"
          isLoading={portfolioLoading || withdrawalsLoading || fundingLoading}
        />
      </div>

      <PendingRequestTabs
        title="Pending Requests"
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
