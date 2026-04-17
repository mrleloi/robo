import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import PortfolioTemplateListPage from './PortfolioTemplateListPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../hooks/usePortfolioTemplates', () => ({
  usePortfolioTemplates: () => ({ data: { data: [], total: 0 }, isLoading: false }),
}));

vi.mock('../components/TemplateFormModal', () => ({
  TemplateFormModal: () => null,
}));

describe('PortfolioTemplateListPage', () => {
  it('renders page title', () => {
    render(<PortfolioTemplateListPage />);
    expect(screen.getByText('Portfolio Templates')).toBeInTheDocument();
  });

  it('renders empty state', () => {
    render(<PortfolioTemplateListPage />);
    expect(screen.getByText('No portfolio templates')).toBeInTheDocument();
  });
});
