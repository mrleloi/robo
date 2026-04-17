import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import FundingListPage from './FundingListPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

vi.mock('../hooks/useFundingRequests', () => ({
  useFundingRequests: () => ({ data: { data: [], total: 0 }, isLoading: false }),
  useApproveFundingRequest: () => ({ mutate: vi.fn(), isPending: false }),
  useRejectFundingRequest: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('../components/FundingApprovalBar', () => ({
  FundingApprovalBar: () => null,
}));

describe('FundingListPage', () => {
  it('renders page title', () => {
    render(<FundingListPage />);
    expect(screen.getByText('Funding Requests')).toBeInTheDocument();
  });

  it('renders empty state', () => {
    render(<FundingListPage />);
    expect(screen.getByText('No funding requests found')).toBeInTheDocument();
  });
});
