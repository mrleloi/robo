import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import AccountHoldingDetailPage from './AccountHoldingDetailPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useParams: () => ({ accountId: '1' }),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

vi.mock('../hooks/useHoldings', () => ({
  useAccountHoldings: () => ({ data: { data: [] }, isLoading: false }),
  useAccountBalance: () => ({ data: null, isLoading: false }),
  useAccountMovements: () => ({ data: { data: [], total: 0 }, isLoading: false }),
}));

vi.mock('../components/BalanceSummaryCard', () => ({
  BalanceSummaryCard: () => <div>Balance</div>,
}));
vi.mock('../components/HoldingBreakdownTable', () => ({
  HoldingBreakdownTable: () => <div>Holdings</div>,
}));
vi.mock('../components/MovementHistoryTable', () => ({
  MovementHistoryTable: () => <div>Movements</div>,
}));

describe('AccountHoldingDetailPage', () => {
  it('renders without crashing', () => {
    const { container } = render(<AccountHoldingDetailPage />);
    expect(container).toBeTruthy();
  });
});
