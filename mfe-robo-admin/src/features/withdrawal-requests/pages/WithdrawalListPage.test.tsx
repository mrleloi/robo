import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import WithdrawalListPage from './WithdrawalListPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../hooks/useWithdrawalRequests', () => ({
  useWithdrawalRequests: () => ({ data: { data: [], total: 0 }, isLoading: false }),
  useApproveWithdrawalRequest: () => ({ mutate: vi.fn(), isPending: false }),
  useRejectWithdrawalRequest: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('../components/WithdrawalApprovalBar', () => ({
  WithdrawalApprovalBar: () => null,
}));

vi.mock('../components/ExportReportModal', () => ({
  ExportReportModal: () => null,
}));

describe('WithdrawalListPage', () => {
  it('renders page title', () => {
    render(<WithdrawalListPage />);
    expect(screen.getByText('Withdrawal Requests')).toBeInTheDocument();
  });

  it('renders empty state', () => {
    render(<WithdrawalListPage />);
    expect(screen.getByText('No withdrawal requests found')).toBeInTheDocument();
  });
});
