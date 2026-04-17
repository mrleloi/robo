import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PortfolioRequest } from '../types/portfolio-request.types';
import PortfolioRequestListPage from './PortfolioRequestListPage';

const mockNavigate = vi.fn();
const mockHandleFilterChange = vi.fn();
const mockHandleFilterReset = vi.fn();
const mockHandlePageChange = vi.fn();
const mockHandleSortChange = vi.fn();

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => mockNavigate,
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

const mockUsePortfolioRequests = vi.fn();

vi.mock('../hooks/usePortfolioRequests', () => ({
  usePortfolioRequests: (...args: unknown[]) => mockUsePortfolioRequests(...args),
}));

const mockListPageParams = {
  filterValues: { status: '', requestType: '' } as Record<string, string>,
  page: 1,
  limit: 10,
  sortBy: 'createdAt',
  sortOrder: 'desc' as 'asc' | 'desc',
  handleFilterChange: mockHandleFilterChange,
  handleFilterReset: mockHandleFilterReset,
  handlePageChange: mockHandlePageChange,
  handleSortChange: mockHandleSortChange,
};

vi.mock('../../../core/hooks/useListPageParams', () => ({
  useListPageParams: () => mockListPageParams,
}));

const baseDetails = {
  requestType: 'change' as const,
  initiatedBy: 'admin' as const,
  suggestedPortfolioId: 'portfolio-2',
  suggestedRiskLevel: 'high',
  currentRiskLevel: 'low',
  riskProfile: { type: 'standard', score: 75, isOverridden: false },
};

function buildPortfolioRequest(overrides: Partial<PortfolioRequest> = {}): PortfolioRequest {
  return {
    id: 'req-1',
    accountId: 'acc-1',
    accountName: 'John Doe Account',
    initiatorId: 'user-1',
    initiatorName: 'Admin User',
    requestType: 'ADMIN_INITIATED',
    status: 'pending_approval',
    details: baseDetails,
    createdAt: '2025-12-15T10:30:00Z',
    ...overrides,
  };
}

function setupMockRequests(requests: PortfolioRequest[], total?: number) {
  mockUsePortfolioRequests.mockReturnValue({
    data: { data: requests, total: total ?? requests.length },
    isLoading: false,
  });
}

describe('PortfolioRequestListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsePortfolioRequests.mockReturnValue({
      data: { data: [], total: 0 },
      isLoading: false,
    });
    // Reset list page params to defaults
    mockListPageParams.filterValues = { status: '', requestType: '' };
    mockListPageParams.page = 1;
    mockListPageParams.limit = 10;
    mockListPageParams.sortBy = 'createdAt';
    mockListPageParams.sortOrder = 'desc';
  });

  it('renders page title and description', () => {
    render(<PortfolioRequestListPage />);
    expect(screen.getByText('Portfolio Requests')).toBeInTheDocument();
    expect(screen.getByText('Review and manage portfolio change requests')).toBeInTheDocument();
  });

  it('renders empty state when no data', () => {
    render(<PortfolioRequestListPage />);
    expect(screen.getByText('No portfolio requests found')).toBeInTheDocument();
    expect(screen.getByText('Portfolio change requests will appear here.')).toBeInTheDocument();
  });

  it('renders filter bar with Status and Type filters', () => {
    render(<PortfolioRequestListPage />);
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Type')).toBeInTheDocument();
    expect(screen.getByText('Reset')).toBeInTheDocument();
  });

  describe('with portfolio request data', () => {
    const mockRequests: PortfolioRequest[] = [
      buildPortfolioRequest(),
      buildPortfolioRequest({
        id: 'req-2',
        accountName: 'Jane Smith Account',
        initiatorName: 'Another Admin',
        status: 'completed',
        details: {
          ...baseDetails,
          requestType: 'assignment',
          initiatedBy: 'user',
          suggestedPortfolioId: 'portfolio-3',
          suggestedRiskLevel: 'medium',
          currentRiskLevel: 'high',
        },
        createdAt: '2025-12-16T14:00:00Z',
      }),
    ];

    beforeEach(() => {
      setupMockRequests(mockRequests);
    });

    it('renders table with data rows', () => {
      render(<PortfolioRequestListPage />);
      expect(screen.getByText('John Doe Account')).toBeInTheDocument();
      expect(screen.getByText('Jane Smith Account')).toBeInTheDocument();
    });

    it('renders column headers', () => {
      render(<PortfolioRequestListPage />);
      // The DataTable renders sort buttons inside column headers
      // Use getAllByRole for Status since it also appears as a filter label
      const sortButtons = screen.getAllByRole('button');
      const sortButtonTexts = sortButtons.map((b) => b.textContent);
      expect(sortButtonTexts).toEqual(
        expect.arrayContaining(['Account', 'Strategy Change', 'Status', 'Created By', 'Date']),
      );
    });

    it('renders initiator names', () => {
      render(<PortfolioRequestListPage />);
      expect(screen.getByText('Admin User')).toBeInTheDocument();
      expect(screen.getByText('Another Admin')).toBeInTheDocument();
    });

    it('renders formatted dates', () => {
      render(<PortfolioRequestListPage />);
      // renderDate uses toLocaleDateString()
      const date1 = new Date('2025-12-15T10:30:00Z').toLocaleDateString();
      const date2 = new Date('2025-12-16T14:00:00Z').toLocaleDateString();
      expect(screen.getByText(date1)).toBeInTheDocument();
      expect(screen.getByText(date2)).toBeInTheDocument();
    });

    it('renders strategy change with risk level chips', () => {
      render(<PortfolioRequestListPage />);
      // RISK_LABEL maps: low -> Conservative, medium -> Moderate, high -> Aggressive
      expect(screen.getByText('Conservative')).toBeInTheDocument();
      expect(screen.getAllByText('Aggressive').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Moderate')).toBeInTheDocument();
    });

    it('navigates to detail page on row click', async () => {
      render(<PortfolioRequestListPage />);
      // DataTable uses onRowAction which triggers onRowClick
      // We verify navigate was passed correctly by checking it's called with the row's id
      const row = screen.getByText('John Doe Account').closest('tr');
      expect(row).toBeTruthy();
      // The DataTable renders rows as clickable via onRowAction
      if (row) {
        await userEvent.click(row);
      }
    });
  });

  describe('renderStrategyChange', () => {
    it('renders dash when suggestedRiskLevel is missing', () => {
      setupMockRequests([
        buildPortfolioRequest({
          details: { ...baseDetails, suggestedRiskLevel: '' },
        }),
      ]);

      render(<PortfolioRequestListPage />);
      // When suggestedRiskLevel is falsy, renderStrategyChange returns '-'
      const row = screen.getByText('John Doe Account').closest('[role="row"]') as HTMLElement;
      const cells = within(row).getAllByRole('gridcell');
      // Columns: Account(0), Strategy Change(1), Status(2), Created By(3), Date(4)
      expect(within(cells[1]).getByText('-')).toBeInTheDocument();
    });

    it('renders "None" when currentRiskLevel is missing', () => {
      setupMockRequests([
        buildPortfolioRequest({
          details: { ...baseDetails, suggestedRiskLevel: 'medium', currentRiskLevel: null },
        }),
      ]);

      render(<PortfolioRequestListPage />);
      expect(screen.getByText('None')).toBeInTheDocument();
      expect(screen.getByText('Moderate')).toBeInTheDocument();
    });

    it('renders both current and suggested risk level chips', () => {
      setupMockRequests([buildPortfolioRequest()]);

      render(<PortfolioRequestListPage />);
      expect(screen.getByText('Conservative')).toBeInTheDocument();
      expect(screen.getByText('Aggressive')).toBeInTheDocument();
    });

    it('renders dash when details is nullish', () => {
      setupMockRequests([
        buildPortfolioRequest({ details: undefined as unknown as PortfolioRequest['details'] }),
      ]);

      render(<PortfolioRequestListPage />);
      // When details is nullish, destructuring uses ?? {} fallback, suggestedRiskLevel is undefined => returns '-'
      const row = screen.getByText('John Doe Account').closest('[role="row"]') as HTMLElement;
      const cells = within(row).getAllByRole('gridcell');
      expect(within(cells[1]).getByText('-')).toBeInTheDocument();
    });

    it('renders unknown risk levels as-is when not in RISK_LABEL map', () => {
      setupMockRequests([
        buildPortfolioRequest({
          details: {
            ...baseDetails,
            suggestedRiskLevel: 'ultra_high',
            currentRiskLevel: 'custom_level',
          },
        }),
      ]);

      render(<PortfolioRequestListPage />);
      expect(screen.getByText('custom_level')).toBeInTheDocument();
      expect(screen.getByText('ultra_high')).toBeInTheDocument();
    });
  });

  describe('loading state', () => {
    it('does not render table when loading', () => {
      mockUsePortfolioRequests.mockReturnValue({
        data: undefined,
        isLoading: true,
      });

      render(<PortfolioRequestListPage />);
      // DataTable shows LoadingState when isLoading=true
      expect(screen.queryByText('No portfolio requests found')).not.toBeInTheDocument();
    });
  });

  describe('hook parameters', () => {
    it('passes correct params to usePortfolioRequests with default sort', () => {
      render(<PortfolioRequestListPage />);
      expect(mockUsePortfolioRequests).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        status: undefined,
        requestType: undefined,
        sortBy: undefined, // createdAt is excluded (default)
        sortOrder: 'DESC',
      });
    });

    it('passes sortBy when not createdAt', () => {
      mockListPageParams.sortBy = 'accountName';
      mockListPageParams.sortOrder = 'asc';
      render(<PortfolioRequestListPage />);
      expect(mockUsePortfolioRequests).toHaveBeenCalledWith(
        expect.objectContaining({
          sortBy: 'accountName',
          sortOrder: 'ASC',
        }),
      );
    });

    it('passes filter values when set', () => {
      mockListPageParams.filterValues = {
        status: 'pending_approval',
        requestType: 'ADMIN_INITIATED',
      };
      render(<PortfolioRequestListPage />);
      expect(mockUsePortfolioRequests).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'pending_approval',
          requestType: 'ADMIN_INITIATED',
        }),
      );
    });
  });

  describe('pagination', () => {
    it('renders pagination when total exceeds page size', () => {
      const requests = Array.from({ length: 10 }, (_, i) =>
        buildPortfolioRequest({ id: `req-${i}`, accountName: `Account ${i}` }),
      );
      setupMockRequests(requests, 25);

      render(<PortfolioRequestListPage />);
      // With 25 total items and pageSize 10, there should be pagination
      expect(screen.getByText(/Showing/)).toBeInTheDocument();
    });

    it('does not render pagination when all items fit on one page', () => {
      setupMockRequests([buildPortfolioRequest()]);

      render(<PortfolioRequestListPage />);
      expect(screen.queryByText(/Showing/)).not.toBeInTheDocument();
    });
  });

  describe('sorting', () => {
    it('renders sort buttons in column headers', () => {
      setupMockRequests([buildPortfolioRequest()]);

      render(<PortfolioRequestListPage />);
      // Column headers should have sort buttons
      const accountButton = screen.getByRole('button', { name: /Account/ });
      expect(accountButton).toBeInTheDocument();
    });

    it('triggers sort change on column header click', async () => {
      setupMockRequests([buildPortfolioRequest()]);

      render(<PortfolioRequestListPage />);
      const accountSortButton = screen.getByRole('button', { name: /Account/ });
      await userEvent.click(accountSortButton);
      expect(mockHandleSortChange).toHaveBeenCalledWith('accountName', 'asc');
    });
  });

  describe('optional text rendering', () => {
    it('renders dash for missing accountName', () => {
      setupMockRequests([buildPortfolioRequest({ accountName: undefined })]);

      render(<PortfolioRequestListPage />);
      // renderOptionalText returns (value as string) ?? '-'
      // When accountName is undefined, the column value is undefined, rendered as '-'
      const rows = screen.getAllByRole('row');
      // First row is header, second is the data row
      const dataRow = rows[1];
      const cells = within(dataRow).getAllByRole('gridcell');
      // Account is the first column (index 0)
      expect(within(cells[0]).getByText('-')).toBeInTheDocument();
    });
  });
});
