import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import ClientListPage from './ClientListPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../hooks/useClients', () => ({
  useClients: () => ({ data: { data: [], total: 0 }, isLoading: false }),
}));

describe('ClientListPage', () => {
  it('renders page title', () => {
    render(<ClientListPage />);
    expect(screen.getByText('Clients')).toBeInTheDocument();
  });

  it('renders empty state', () => {
    render(<ClientListPage />);
    expect(screen.getByText('No clients found')).toBeInTheDocument();
  });
});
