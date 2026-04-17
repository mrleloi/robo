import { renderWithProviders } from '@/test/utils/render';
import { describe, it, vi } from 'vitest';

import { SystemAdminDashboard } from './SystemAdminDashboard';

vi.mock('../hooks/useDashboard', () => ({
  useUserCount: () => ({ data: 0, isLoading: false }),
  useClientCount: () => ({ data: 0, isLoading: false }),
  useHoldingsCount: () => ({ data: 0, isLoading: false }),
  usePendingData: () => ({
    pendingPortfolio: undefined,
    pendingWithdrawals: undefined,
    pendingFunding: undefined,
    portfolioLoading: false,
    withdrawalsLoading: false,
    fundingLoading: false,
  }),
}));

vi.mock('react-router', async () => {
  const actual = await vi.importActual('react-router');
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  };
});

describe('SystemAdminDashboard', () => {
  it('renders without crashing', () => {
    renderWithProviders(<SystemAdminDashboard />);
  });
});
