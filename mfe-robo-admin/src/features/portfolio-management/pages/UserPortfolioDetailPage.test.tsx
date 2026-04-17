import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import UserPortfolioDetailPage from './UserPortfolioDetailPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
  useParams: () => ({ id: '1' }),
}));

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const mockUseUserPortfolio = vi.fn();

vi.mock('../hooks/useUserPortfolios', () => ({
  useUserPortfolio: (...args: unknown[]) => mockUseUserPortfolio(...args),
  useDeleteUserPortfolio: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('../components/RequestChangeModal', () => ({
  RequestChangeModal: () => null,
}));

vi.mock('../components/AllocationSection', () => ({
  AllocationSection: () => null,
}));

const baseMockPortfolio = {
  id: '1',
  name: 'My Portfolio',
  description: 'Test description',
  riskLevel: 'low',
  userName: 'John Doe',
  templateName: 'Conservative',
  createdAt: '2024-01-01',
  status: 'active',
  isPrimary: true,
  details: [],
};

describe('UserPortfolioDetailPage', () => {
  it('renders portfolio detail fields', () => {
    mockUseUserPortfolio.mockReturnValue({ data: baseMockPortfolio, isLoading: false });
    render(<UserPortfolioDetailPage />);

    expect(screen.getAllByText('My Portfolio').length).toBeGreaterThan(0);
    expect(screen.getByText('Test description')).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('active')).toBeInTheDocument();
    expect(screen.getByText('Yes')).toBeInTheDocument();
  });

  it('shows Request Change button for primary portfolios', () => {
    mockUseUserPortfolio.mockReturnValue({ data: baseMockPortfolio, isLoading: false });
    render(<UserPortfolioDetailPage />);

    expect(screen.getByText('Request Change')).toBeInTheDocument();
  });

  it('hides Request Change button for non-primary portfolios', () => {
    mockUseUserPortfolio.mockReturnValue({
      data: { ...baseMockPortfolio, isPrimary: false },
      isLoading: false,
    });
    render(<UserPortfolioDetailPage />);

    expect(screen.queryByText('Request Change')).not.toBeInTheDocument();
    expect(screen.getByText('No')).toBeInTheDocument();
  });

  it('renders not found state when portfolio is null', () => {
    mockUseUserPortfolio.mockReturnValue({ data: null, isLoading: false });
    render(<UserPortfolioDetailPage />);

    expect(screen.getByText('The portfolio could not be found.')).toBeInTheDocument();
  });

  it('renders loading state', () => {
    mockUseUserPortfolio.mockReturnValue({ data: undefined, isLoading: true });
    render(<UserPortfolioDetailPage />);

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('renders without status when status is absent', () => {
    mockUseUserPortfolio.mockReturnValue({
      data: { ...baseMockPortfolio, status: undefined },
      isLoading: false,
    });
    render(<UserPortfolioDetailPage />);

    expect(screen.queryByText('Status')).not.toBeInTheDocument();
  });

  it('renders without primary field when isPrimary is undefined', () => {
    mockUseUserPortfolio.mockReturnValue({
      data: { ...baseMockPortfolio, isPrimary: undefined },
      isLoading: false,
    });
    render(<UserPortfolioDetailPage />);

    expect(screen.queryByText('Request Change')).not.toBeInTheDocument();
    expect(screen.queryByText('Primary')).not.toBeInTheDocument();
  });

  it('falls back to portfolio id when name is null', () => {
    mockUseUserPortfolio.mockReturnValue({
      data: { ...baseMockPortfolio, name: null },
      isLoading: false,
    });
    render(<UserPortfolioDetailPage />);

    expect(screen.getByText('1')).toBeInTheDocument();
  });
});
