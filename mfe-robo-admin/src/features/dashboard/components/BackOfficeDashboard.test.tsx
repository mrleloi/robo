import { renderWithProviders } from '@/test/utils/render';
import { describe, it, vi } from 'vitest';

import { BackOfficeDashboard } from './BackOfficeDashboard';

vi.mock('../hooks/useDashboard', () => ({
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

describe('BackOfficeDashboard', () => {
  it('renders without crashing', () => {
    renderWithProviders(<BackOfficeDashboard />);
  });
});
