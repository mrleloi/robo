import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import FundingDetailPage from './FundingDetailPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
  useParams: () => ({ id: '1' }),
}));

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../../../core/components/RequestActionModal', () => ({
  RequestActionModal: () => null,
}));

vi.mock('../hooks/useFundingRequests', () => ({
  useFundingRequest: () => ({
    data: {
      id: '1',
      status: 'pending_approval',
      amount: '10000',
      currency: 'SGD',
      requesterName: 'Jane Smith',
      accountName: 'Account A',
      accountId: 'a1',
      createdAt: '2024-01-15',
    },
    isLoading: false,
  }),
  useApproveFundingRequest: () => ({ mutate: vi.fn(), isPending: false }),
  useRejectFundingRequest: () => ({ mutate: vi.fn(), isPending: false }),
}));

describe('FundingDetailPage', () => {
  it('renders request details', () => {
    render(<FundingDetailPage />);
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
  });
});
