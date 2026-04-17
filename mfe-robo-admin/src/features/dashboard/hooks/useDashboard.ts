import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '../../../core/auth/hooks/usePermissions';
import { dashboardApi } from '../apis/dashboard';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  pendingPortfolio: () => [...dashboardKeys.all, 'pending-portfolio'] as const,
  pendingWithdrawals: () => [...dashboardKeys.all, 'pending-withdrawals'] as const,
  pendingFunding: () => [...dashboardKeys.all, 'pending-funding'] as const,
  userCount: () => [...dashboardKeys.all, 'user-count'] as const,
  clientCount: () => [...dashboardKeys.all, 'client-count'] as const,
  holdingsCount: () => [...dashboardKeys.all, 'holdings-count'] as const,
  recentClients: () => [...dashboardKeys.all, 'recent-clients'] as const,
  recentPortfolioRequests: () => [...dashboardKeys.all, 'recent-portfolio-requests'] as const,
  recentAuditLogs: () => [...dashboardKeys.all, 'recent-audit-logs'] as const,
};

// Pending approval queues
export function usePendingPortfolioRequests() {
  const { hasAnyPermission } = usePermissions();
  return useQuery({
    queryKey: dashboardKeys.pendingPortfolio(),
    queryFn: () => dashboardApi.getPendingPortfolioRequests(),
    enabled: hasAnyPermission(['portfolio-requests:approve', 'portfolio-requests:read']),
    refetchInterval: 30000,
  });
}

export function usePendingWithdrawals() {
  const { hasAnyPermission } = usePermissions();
  return useQuery({
    queryKey: dashboardKeys.pendingWithdrawals(),
    queryFn: () => dashboardApi.getPendingWithdrawals(),
    enabled: hasAnyPermission(['withdraw-requests:approve', 'withdraw-requests:read']),
    refetchInterval: 30000,
  });
}

export function usePendingFunding() {
  const { hasAnyPermission } = usePermissions();
  return useQuery({
    queryKey: dashboardKeys.pendingFunding(),
    queryFn: () => dashboardApi.getPendingFunding(),
    enabled: hasAnyPermission(['funding-requests:approve', 'funding-requests:read']),
    refetchInterval: 30000,
  });
}

/** Aggregates pending queue data shared between BackOfficeDashboard and SystemAdminDashboard. */
export function usePendingData() {
  const { data: pendingPortfolio, isLoading: portfolioLoading } = usePendingPortfolioRequests();
  const { data: pendingWithdrawals, isLoading: withdrawalsLoading } = usePendingWithdrawals();
  const { data: pendingFunding, isLoading: fundingLoading } = usePendingFunding();

  return {
    pendingPortfolio,
    pendingWithdrawals,
    pendingFunding,
    portfolioLoading,
    withdrawalsLoading,
    fundingLoading,
  };
}

// Counts
export function useUserCount() {
  const { hasPermission } = usePermissions();
  return useQuery({
    queryKey: dashboardKeys.userCount(),
    queryFn: () => dashboardApi.getUserCount(),
    enabled: hasPermission('users:read'),
    select: (data) => data?.total ?? 0,
  });
}

export function useClientCount() {
  const { hasPermission } = usePermissions();
  return useQuery({
    queryKey: dashboardKeys.clientCount(),
    queryFn: () => dashboardApi.getClientCount(),
    enabled: hasPermission('clients:read'),
    select: (data) => data?.total ?? 0,
  });
}

export function useHoldingsCount() {
  const { hasPermission } = usePermissions();
  return useQuery({
    queryKey: dashboardKeys.holdingsCount(),
    queryFn: () => dashboardApi.getHoldingsCount(),
    enabled: hasPermission('holdings:read'),
    select: (data) => data?.total ?? 0,
  });
}

// Recent items
export function useRecentClients(limit = 5) {
  const { hasPermission } = usePermissions();
  return useQuery({
    queryKey: dashboardKeys.recentClients(),
    queryFn: () => dashboardApi.getRecentClients(limit),
    enabled: hasPermission('clients:read'),
    select: (data) => data?.data ?? [],
  });
}

export function useRecentPortfolioRequests(limit = 5) {
  const { hasPermission } = usePermissions();
  return useQuery({
    queryKey: dashboardKeys.recentPortfolioRequests(),
    queryFn: () => dashboardApi.getRecentPortfolioRequests(limit),
    enabled: hasPermission('portfolio-requests:read'),
    select: (data) => data?.data ?? [],
  });
}

export function useRecentAuditLogs(limit = 10) {
  const { hasPermission } = usePermissions();
  return useQuery({
    queryKey: dashboardKeys.recentAuditLogs(),
    queryFn: () => dashboardApi.getRecentAuditLogs(limit),
    enabled: hasPermission('audit-logs:read'),
    select: (data) => data?.data ?? [],
  });
}
