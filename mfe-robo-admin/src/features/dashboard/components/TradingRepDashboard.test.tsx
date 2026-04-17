import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { TradingRepDashboard } from './TradingRepDashboard';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
}));

vi.mock('../hooks/useDashboard', () => ({
  useClientCount: () => ({ data: 5, isLoading: false }),
  useHoldingsCount: () => ({ data: 20, isLoading: false }),
  useRecentClients: () => ({ data: [], isLoading: false }),
  useRecentPortfolioRequests: () => ({ data: [], isLoading: false }),
  useRecentAuditLogs: () => ({ data: [], isLoading: false }),
  usePendingData: () => ({
    pendingPortfolio: { data: [], total: 0 },
    pendingWithdrawals: { data: [], total: 0 },
    pendingFunding: { data: [], total: 0 },
    portfolioLoading: false,
    withdrawalsLoading: false,
    fundingLoading: false,
  }),
}));

describe('TradingRepDashboard', () => {
  it('renders without crashing', () => {
    const { container } = render(<TradingRepDashboard />);
    expect(container).toBeTruthy();
  });
});
