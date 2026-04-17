import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import WithdrawalDetailPage from './WithdrawalDetailPage';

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

vi.mock('../hooks/useWithdrawalRequests', () => ({
  useWithdrawalRequest: () => ({
    data: {
      id: '1',
      status: 'pending_approval',
      amount: '5000',
      currency: 'USD',
      requesterName: 'John Doe',
      accountName: 'Account 1',
      accountId: 'a1',
      requestType: 'full_withdrawal',
      createdAt: '2024-01-01',
      bankName: 'Test Bank',
      bankAccountNumber: '12345',
    },
    isLoading: false,
  }),
  useApproveWithdrawalRequest: () => ({ mutate: vi.fn(), isPending: false }),
  useRejectWithdrawalRequest: () => ({ mutate: vi.fn(), isPending: false }),
  useProcessWithdrawalRequest: () => ({ mutate: vi.fn(), isPending: false }),
}));

describe('WithdrawalDetailPage', () => {
  it('renders request details', () => {
    render(<WithdrawalDetailPage />);
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });
});
