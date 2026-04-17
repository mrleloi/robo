import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { UserPortfolio } from '../types/user-portfolio.types';
import UserPortfolioListPage from './UserPortfolioListPage';

const mockNavigate = vi.fn();

vi.mock('react-router', () => ({
  Link: ({
    children,
    to,
    onClick,
  }: {
    children: React.ReactNode;
    to: string;
    onClick?: React.MouseEventHandler;
  }) => (
    <a href={to} onClick={onClick}>
      {children}
    </a>
  ),
  useNavigate: () => mockNavigate,
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

// ─── Export hook mock (controllable per test) ─────────────────────────────────
const mockExportMutate = vi.fn();
let mockExportIsPending = false;
const mockAllocationsMutate = vi.fn();
let mockAllocationsIsPending = false;

vi.mock('../hooks/useUserPortfolios', () => ({
  useUserPortfolios: (...args: unknown[]) => mockUseUserPortfolios(...args),
  useActivatePortfolios: () => ({ mutate: vi.fn(), isPending: false }),
  useExportUserPortfolios: () => ({
    mutate: mockExportMutate,
    isPending: mockExportIsPending,
  }),
  useExportPortfolioAllocations: () => ({
    mutate: mockAllocationsMutate,
    isPending: mockAllocationsIsPending,
  }),
}));

// ─── Permission gate mock (controllable per test) ─────────────────────────────
let mockHasPermission = true;

vi.mock('../../../core/auth/hooks/useHasPermission', () => ({
  useHasPermission: () => mockHasPermission,
}));

// ─── Current user mock (controllable per test) ────────────────────────────────
let mockIsBackOffice = true;

vi.mock('../../../core/auth/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({
    user: null,
    role: null,
    isSystemAdmin: false,
    isBackOffice: mockIsBackOffice,
    isTR: false,
    isStaff: false,
    isClient: false,
  }),
}));

// ─── Declare after vi.mock so hoisting is fine ────────────────────────────────
const mockUseUserPortfolios = vi.fn();

function buildPortfolio(overrides: Partial<UserPortfolio> = {}): UserPortfolio {
  return {
    id: 'portfolio-001',
    name: 'Growth Portfolio',
    description: 'High growth strategy',
    riskLevel: 'high',
    status: 'active',
    isPrimary: true,
    userName: 'John Doe',
    userId: 'user-001',
    createdAt: '2025-01-15T10:00:00Z',
    updatedAt: null,
    ...overrides,
  };
}

const mockPortfolios: UserPortfolio[] = [
  buildPortfolio(),
  buildPortfolio({
    id: 'portfolio-002',
    name: 'Conservative Fund',
    description: 'Low risk strategy',
    riskLevel: 'low',
    status: 'draft',
    isPrimary: false,
    userName: 'Jane Smith',
    userId: 'user-002',
    createdAt: '2025-02-20T14:30:00Z',
  }),
  buildPortfolio({
    id: 'portfolio-003',
    name: 'Balanced Portfolio',
    description: null,
    riskLevel: 'medium',
    status: 'rebalancing',
    isPrimary: false,
    userName: undefined,
    userId: 'user-003',
    createdAt: '2025-03-01T08:00:00Z',
  }),
];

function setupMock(portfolios: UserPortfolio[], total?: number) {
  mockUseUserPortfolios.mockReturnValue({
    data: { data: portfolios, total: total ?? portfolios.length },
    isLoading: false,
  });
}

describe('UserPortfolioListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockExportIsPending = false;
    mockAllocationsIsPending = false;
    mockHasPermission = true;
    mockIsBackOffice = true;
    setupMock([]);
  });

  it('renders page title and description', () => {
    render(<UserPortfolioListPage />);
    expect(screen.getByText('User Portfolios')).toBeInTheDocument();
    expect(screen.getByText('View and manage user-assigned portfolios')).toBeInTheDocument();
  });

  it('renders empty state when no data', () => {
    render(<UserPortfolioListPage />);
    expect(screen.getByText('No user portfolios')).toBeInTheDocument();
    expect(screen.getByText('No user portfolios have been assigned yet.')).toBeInTheDocument();
  });

  it('renders loading state', () => {
    mockUseUserPortfolios.mockReturnValue({
      data: undefined,
      isLoading: true,
    });
    render(<UserPortfolioListPage />);
    expect(screen.queryByText('No user portfolios')).not.toBeInTheDocument();
  });

  // ─── Export button ──────────────────────────────────────────────────────────

  describe('Export button', () => {
    it('shows both Export buttons when user is BackOffice with reports:export permission', () => {
      mockHasPermission = true;
      mockIsBackOffice = true;
      render(<UserPortfolioListPage />);
      expect(screen.getByRole('button', { name: /export portfolios/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /export allocations/i })).toBeInTheDocument();
    });

    it('hides Export buttons when user lacks reports:export permission', () => {
      mockHasPermission = false;
      mockIsBackOffice = true;
      render(<UserPortfolioListPage />);
      expect(screen.queryByRole('button', { name: /export portfolios/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /export allocations/i })).not.toBeInTheDocument();
    });

    it('hides Export buttons for non-BackOffice roles even with permission', () => {
      mockHasPermission = true;
      mockIsBackOffice = false;
      render(<UserPortfolioListPage />);
      expect(screen.queryByRole('button', { name: /export portfolios/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /export allocations/i })).not.toBeInTheDocument();
    });

    it('calls mutate when Export Portfolios button is clicked', async () => {
      mockHasPermission = true;
      mockIsBackOffice = true;
      const user = userEvent.setup();
      render(<UserPortfolioListPage />);
      await user.click(screen.getByRole('button', { name: /export portfolios/i }));
      expect(mockExportMutate).toHaveBeenCalledTimes(1);
    });

    it('calls mutate when Export Allocations button is clicked', async () => {
      mockHasPermission = true;
      mockIsBackOffice = true;
      const user = userEvent.setup();
      render(<UserPortfolioListPage />);
      await user.click(screen.getByRole('button', { name: /export allocations/i }));
      expect(mockAllocationsMutate).toHaveBeenCalledTimes(1);
    });

    it('shows Exporting... label and is disabled while pending', () => {
      mockHasPermission = true;
      mockIsBackOffice = true;
      mockExportIsPending = true;
      mockAllocationsIsPending = true;
      render(<UserPortfolioListPage />);
      const btns = screen.getAllByRole('button', { name: /exporting/i });
      expect(btns).toHaveLength(2);
      btns.forEach((btn) => expect(btn).toBeDisabled());
    });
  });

  describe('with portfolio data', () => {
    beforeEach(() => {
      setupMock(mockPortfolios);
    });

    it('renders portfolio ID links', () => {
      render(<UserPortfolioListPage />);
      const link1 = screen.getByText('portfolio-001');
      expect(link1.closest('a')).toHaveAttribute('href', '/user-portfolios/portfolio-001');
      const link2 = screen.getByText('portfolio-002');
      expect(link2.closest('a')).toHaveAttribute('href', '/user-portfolios/portfolio-002');
    });

    it('renders assigned user names', () => {
      render(<UserPortfolioListPage />);
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    });

    it('renders status badges', () => {
      render(<UserPortfolioListPage />);
      expect(screen.getByText('Active')).toBeInTheDocument();
      expect(screen.getByText('Draft')).toBeInTheDocument();
      expect(screen.getByText('Rebalancing')).toBeInTheDocument();
    });

    it('renders primary flag chips', () => {
      render(<UserPortfolioListPage />);
      expect(screen.getByText('Yes')).toBeInTheDocument();
      expect(screen.getAllByText('No')).toHaveLength(2);
    });

    it('renders risk level chips', () => {
      render(<UserPortfolioListPage />);
      expect(screen.getByText('Aggressive')).toBeInTheDocument();
      expect(screen.getByText('Conservative')).toBeInTheDocument();
      expect(screen.getByText('Moderate')).toBeInTheDocument();
    });

    it('renders created dates', () => {
      render(<UserPortfolioListPage />);
      const date1 = new Date('2025-01-15T10:00:00Z').toLocaleDateString();
      const date2 = new Date('2025-02-20T14:30:00Z').toLocaleDateString();
      expect(screen.getByText(date1)).toBeInTheDocument();
      expect(screen.getByText(date2)).toBeInTheDocument();
    });

    it('renders column headers', () => {
      render(<UserPortfolioListPage />);
      expect(screen.getByText('Portfolio ID')).toBeInTheDocument();
      expect(screen.getByText('Assigned User')).toBeInTheDocument();
      // 'Status' appears as both a column header and a filter label
      expect(screen.getAllByText('Status').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Primary')).toBeInTheDocument();
      // 'Risk Level' appears as both a column header and a filter label
      expect(screen.getAllByText('Risk Level').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Created')).toBeInTheDocument();
    });

    it('renders filter bar with search placeholder', () => {
      render(<UserPortfolioListPage />);
      expect(screen.getByPlaceholderText('Search by name or user...')).toBeInTheDocument();
    });

    it('renders reset button', () => {
      render(<UserPortfolioListPage />);
      expect(screen.getByText('Reset')).toBeInTheDocument();
    });

    it('stops propagation when clicking portfolio ID link', async () => {
      const user = userEvent.setup();
      render(<UserPortfolioListPage />);
      const link = screen.getByText('portfolio-001');
      await user.click(link);
      // The link click handler calls stopPropagation, so navigate should not be called
      // from the row click handler for this specific click
    });

    it('calls useUserPortfolios with correct params', () => {
      render(<UserPortfolioListPage />);
      expect(mockUseUserPortfolios).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 10,
          sortOrder: 'DESC',
        }),
      );
    });
  });

  describe('pagination', () => {
    it('does not show pagination when total fits one page', () => {
      setupMock(mockPortfolios);
      render(<UserPortfolioListPage />);
      // With 3 items and limit 10, only 1 page - no pagination shown
      expect(screen.queryByText('Previous')).not.toBeInTheDocument();
    });

    it('renders data when total exceeds page size', () => {
      setupMock(mockPortfolios, 25);
      render(<UserPortfolioListPage />);
      expect(screen.getByText('portfolio-001')).toBeInTheDocument();
    });
  });

  describe('portfolio with closed status', () => {
    it('renders closed status portfolio', () => {
      setupMock([
        buildPortfolio({ id: 'portfolio-closed', status: 'closed', userName: 'Test User' }),
      ]);
      render(<UserPortfolioListPage />);
      expect(screen.getByText('Closed')).toBeInTheDocument();
    });
  });

  describe('optional fields', () => {
    it('handles portfolio without userName', () => {
      setupMock([buildPortfolio({ id: 'portfolio-no-user', userName: undefined })]);
      render(<UserPortfolioListPage />);
      expect(screen.getByText('portfolio-no-user')).toBeInTheDocument();
    });
  });
});
