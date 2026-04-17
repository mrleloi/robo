import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import ImportDashboardPage from './ImportDashboardPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../hooks/useImport', () => ({
  useImportBatches: () => ({ data: { data: [], total: 0 }, isLoading: false }),
}));

describe('ImportDashboardPage', () => {
  it('renders page title', () => {
    render(<ImportDashboardPage />);
    expect(screen.getByText('Import')).toBeInTheDocument();
  });
});
