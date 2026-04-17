import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import HoldingsOverviewPage from './HoldingsOverviewPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

vi.mock('../hooks/useHoldings', () => ({
  useHoldings: () => ({ data: { data: [], total: 0 }, isLoading: false }),
}));

describe('HoldingsOverviewPage', () => {
  it('renders page title', () => {
    render(<HoldingsOverviewPage />);
    expect(screen.getByText('Holdings')).toBeInTheDocument();
  });

  it('renders empty state', () => {
    render(<HoldingsOverviewPage />);
    expect(screen.getByText('No holdings found')).toBeInTheDocument();
  });
});
