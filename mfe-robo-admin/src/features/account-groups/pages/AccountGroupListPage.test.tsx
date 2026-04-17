import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import AccountGroupListPage from './AccountGroupListPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../hooks/useAccountGroups', () => ({
  useAccountGroups: () => ({ data: { data: [], total: 0 }, isLoading: false }),
  useCreateAccountGroup: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('../components/AccountGroupFormModal', () => ({
  AccountGroupFormModal: () => null,
}));

describe('AccountGroupListPage', () => {
  it('renders page title', () => {
    render(<AccountGroupListPage />);
    expect(screen.getByText('Account Groups')).toBeInTheDocument();
  });

  it('renders empty state', () => {
    render(<AccountGroupListPage />);
    expect(screen.getByText('No account groups')).toBeInTheDocument();
  });
});
