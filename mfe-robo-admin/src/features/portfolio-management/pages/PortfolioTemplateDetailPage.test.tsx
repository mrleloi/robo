import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import PortfolioTemplateDetailPage from './PortfolioTemplateDetailPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
  useParams: () => ({ id: '1' }),
}));

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../hooks/usePortfolioTemplates', () => ({
  usePortfolioTemplate: () => ({
    data: {
      id: '1',
      name: 'Balanced Portfolio',
      riskLevel: 'medium',
      description: 'A balanced template',
      createdAt: '2024-01-01',
      allocations: [],
    },
    isLoading: false,
  }),
  useDeletePortfolioTemplate: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('../components/AllocationSection', () => ({
  AllocationSection: () => <div data-testid="allocations">Allocations</div>,
}));

vi.mock('../components/TemplateFormModal', () => ({
  TemplateFormModal: () => null,
}));

describe('PortfolioTemplateDetailPage', () => {
  it('renders template name', () => {
    render(<PortfolioTemplateDetailPage />);
    expect(screen.getAllByText('Balanced Portfolio').length).toBeGreaterThan(0);
  });

  it('renders description', () => {
    render(<PortfolioTemplateDetailPage />);
    expect(screen.getByText('A balanced template')).toBeInTheDocument();
  });
});
