import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import PortfolioRequestDetailPage from './PortfolioRequestDetailPage';

const mockNavigate = vi.fn();

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => mockNavigate,
  useParams: () => ({ id: '1' }),
}));

const mockUsePortfolioRequest = vi.fn();
const mockApproveMutate = vi.fn();
const mockRejectMutate = vi.fn();
const mockConfirmMutate = vi.fn();

vi.mock('../hooks/usePortfolioRequests', () => ({
  usePortfolioRequest: (...args: unknown[]) => mockUsePortfolioRequest(...args),
  useApprovePortfolioRequest: () => ({ mutate: mockApproveMutate, isPending: false }),
  useRejectPortfolioRequest: () => ({ mutate: mockRejectMutate, isPending: false }),
  useConfirmPortfolioRequest: () => ({ mutate: mockConfirmMutate, isPending: false }),
}));

vi.mock('../components/ApprovalActions', () => ({
  ApprovalActions: ({ status, isLoading }: { status: string; isLoading: boolean }) => (
    <div data-testid="approval-actions" data-status={status} data-loading={isLoading}>
      Approval Actions
    </div>
  ),
}));

vi.mock('../components/RequestStatusTimeline', () => ({
  RequestStatusTimeline: ({ status }: { status: string }) => (
    <div data-testid="status-timeline" data-status={status}>
      Status Timeline
    </div>
  ),
}));

const baseDetails = {
  requestType: 'change' as const,
  initiatedBy: 'admin' as const,
  currentRiskLevel: 'low',
  suggestedRiskLevel: 'medium',
  suggestedPortfolioId: 'PTF-00000002',
  riskProfile: { type: 'BALANCED', score: 0, isOverridden: false },
};

function buildRequest(overrides: Record<string, unknown> = {}) {
  return {
    id: 'abcd1234-5678-9abc-def0-1234567890ab',
    status: 'pending_approval',
    requestType: 'portfolio_change',
    accountName: 'Portfolio A',
    accountId: 'ACC-001',
    requesterId: 'USR-00000001',
    createdAt: '2024-01-01T00:00:00Z',
    details: { ...baseDetails, riskProfile: { ...baseDetails.riskProfile, isOverridden: true } },
    ...overrides,
  };
}

function setupMock(overrides: Record<string, unknown> = {}, isLoading = false) {
  mockUsePortfolioRequest.mockReturnValue({
    data: Object.keys(overrides).length || isLoading ? buildRequest(overrides) : buildRequest(),
    isLoading,
  });
}

function setupEmptyMock(isLoading = false) {
  mockUsePortfolioRequest.mockReturnValue({ data: undefined, isLoading });
}

function withDetails(detailOverrides: Record<string, unknown>) {
  return { details: { ...baseDetails, ...detailOverrides } };
}

describe('PortfolioRequestDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupMock();
  });

  it('renders request details', () => {
    render(<PortfolioRequestDetailPage />);
    expect(screen.getByText('Portfolio A')).toBeInTheDocument();
    expect(screen.getByText('Request Information')).toBeInTheDocument();
    expect(screen.getByText('Portfolio Change')).toBeInTheDocument();
  });

  it('renders strategy change with risk level chips', () => {
    render(<PortfolioRequestDetailPage />);
    expect(screen.getByText('Conservative')).toBeInTheDocument();
    expect(screen.getByText('Moderate')).toBeInTheDocument();
    expect(screen.getByText('Strategy Change')).toBeInTheDocument();
  });

  it('renders ApprovalActions with correct status', () => {
    render(<PortfolioRequestDetailPage />);
    const actions = screen.getByTestId('approval-actions');
    expect(actions).toHaveAttribute('data-status', 'pending_approval');
    expect(actions).toHaveAttribute('data-loading', 'false');
  });

  it('renders RequestStatusTimeline sidebar', () => {
    render(<PortfolioRequestDetailPage />);
    const timeline = screen.getByTestId('status-timeline');
    expect(timeline).toHaveAttribute('data-status', 'pending_approval');
  });

  it('renders loading state', () => {
    setupEmptyMock(true);
    render(<PortfolioRequestDetailPage />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.queryByText('Request Information')).not.toBeInTheDocument();
  });

  it('renders not found state when request is undefined', () => {
    setupEmptyMock();
    render(<PortfolioRequestDetailPage />);
    expect(screen.getByText('The portfolio request could not be found.')).toBeInTheDocument();
    expect(screen.queryByTestId('approval-actions')).not.toBeInTheDocument();
  });

  describe('conditional fields', () => {
    it('renders Approved By when approverName is present', () => {
      setupMock({ approverName: 'John Admin' });
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('Approved By')).toBeInTheDocument();
      expect(screen.getByText('John Admin')).toBeInTheDocument();
    });

    it('does not render Approved By when approverName is absent', () => {
      render(<PortfolioRequestDetailPage />);
      expect(screen.queryByText('Approved By')).not.toBeInTheDocument();
    });

    it('renders Approved At when approvedAt is present', () => {
      setupMock({ approvedAt: '2024-02-15T10:30:00Z' });
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('Approved At')).toBeInTheDocument();
    });

    it('does not render Approved At when approvedAt is absent', () => {
      render(<PortfolioRequestDetailPage />);
      expect(screen.queryByText('Approved At')).not.toBeInTheDocument();
    });

    it('renders Reason when details.reason is present', () => {
      setupMock(withDetails({ reason: 'Client requested higher risk tolerance' }));
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('Reason')).toBeInTheDocument();
      expect(screen.getByText('Client requested higher risk tolerance')).toBeInTheDocument();
    });

    it('does not render Reason when details.reason is absent', () => {
      render(<PortfolioRequestDetailPage />);
      expect(screen.queryByText('Reason')).not.toBeInTheDocument();
    });

    it('renders Rejection Reason when rejectionReason is present', () => {
      setupMock({ status: 'rejected', rejectionReason: 'Does not meet compliance requirements' });
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('Rejection Reason')).toBeInTheDocument();
      expect(screen.getByText('Does not meet compliance requirements')).toBeInTheDocument();
    });

    it('does not render Rejection Reason when rejectionReason is absent', () => {
      render(<PortfolioRequestDetailPage />);
      expect(screen.queryByText('Rejection Reason')).not.toBeInTheDocument();
    });
  });

  describe('risk level transition display', () => {
    it('renders "None" chip when currentRiskLevel is null', () => {
      setupMock(withDetails({ requestType: 'assignment', currentRiskLevel: null }));
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('None')).toBeInTheDocument();
      expect(screen.getByText('Moderate')).toBeInTheDocument();
    });

    it('renders "None" chip when currentRiskLevel is undefined', () => {
      setupMock({
        details: {
          requestType: 'assignment',
          initiatedBy: 'admin',
          suggestedRiskLevel: 'high',
          suggestedPortfolioId: 'PTF-00000002',
          riskProfile: { type: 'BALANCED', score: 0, isOverridden: false },
        },
      });
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('None')).toBeInTheDocument();
      expect(screen.getByText('Aggressive')).toBeInTheDocument();
    });

    it('does not show override text when isOverridden is false', () => {
      setupMock(withDetails({}));
      render(<PortfolioRequestDetailPage />);
      expect(screen.queryByText('Strategy overridden by admin')).not.toBeInTheDocument();
    });

    it('shows override text when isOverridden is true', () => {
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('Strategy overridden by admin')).toBeInTheDocument();
    });

    it('renders unknown risk levels as raw values', () => {
      setupMock(
        withDetails({ currentRiskLevel: 'custom_level', suggestedRiskLevel: 'ultra_high' }),
      );
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('custom_level')).toBeInTheDocument();
      expect(screen.getByText('ultra_high')).toBeInTheDocument();
    });
  });

  describe('request type display', () => {
    it('renders "Portfolio Assignment" for assignment request type', () => {
      setupMock(withDetails({ requestType: 'assignment' }));
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('Portfolio Assignment')).toBeInTheDocument();
    });

    it('renders "Portfolio Change" for change request type', () => {
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('Portfolio Change')).toBeInTheDocument();
    });
  });

  describe('initiator display', () => {
    it('renders initiatorName when present', () => {
      setupMock({ initiatorName: 'Admin User' });
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('Admin User')).toBeInTheDocument();
    });

    it('renders requesterId when initiatorName is absent', () => {
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('USR-00000001')).toBeInTheDocument();
    });

    it('renders dash when both initiatorName and requesterId are absent', () => {
      setupMock({ initiatorName: undefined, requesterId: undefined });
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('-')).toBeInTheDocument();
    });
  });

  describe('status display', () => {
    it('renders statusDisplayName when available', () => {
      setupMock({ status: 'pending_approval', statusDisplayName: 'Pending Approval' });
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('Pending Approval')).toBeInTheDocument();
    });

    it('formats status with underscores replaced by spaces when statusDisplayName is absent', () => {
      setupMock({ status: 'pending_confirmation' });
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('pending confirmation')).toBeInTheDocument();
    });
  });

  describe('account display', () => {
    it('renders accountId when accountName is absent', () => {
      setupMock({ accountName: undefined });
      render(<PortfolioRequestDetailPage />);
      expect(screen.getByText('ACC-001')).toBeInTheDocument();
    });
  });
});
