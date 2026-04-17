import { GetPendingApprovalsHandler } from '@core/application/portfolio-request/queries/get-pending-approvals/get-pending-approvals.handler';
import { GetPendingApprovalsQuery } from '@core/application/portfolio-request/queries/get-pending-approvals/get-pending-approvals.query';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import type { PortfolioRequestRepositoryPort } from '@core/application/portfolio-request/ports';
import { createMockPortfolioRequestRepository } from '@test/helpers';

describe('GetPendingApprovalsHandler', () => {
  let handler: GetPendingApprovalsHandler;
  let repository: jest.Mocked<PortfolioRequestRepositoryPort>;

  const mockRequests = [
    {
      id: 'REQ-00000001',
      accountId: 'ACC-00000001',
      requesterId: 'USR-00000001',
      requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT,
      status: AccountRequestStatus.PENDING_APPROVAL,
      requestDate: new Date('2024-01-15'),
      createdAt: new Date('2024-01-15'),
    },
    {
      id: 'REQ-00000002',
      accountId: 'ACC-00000002',
      requesterId: 'USR-00000002',
      requestType: AccountRequestType.PORTFOLIO_CHANGE,
      status: AccountRequestStatus.PENDING_APPROVAL,
      requestDate: new Date('2024-01-16'),
      createdAt: new Date('2024-01-16'),
    },
  ];

  const mockPaginatedResult = {
    data: mockRequests,
    total: 2,
    page: 1,
    limit: 20,
    totalPages: 1,
  };

  beforeEach(() => {
    repository = createMockPortfolioRequestRepository();

    handler = new GetPendingApprovalsHandler(repository);
  });

  describe('execute', () => {
    it('should return paginated pending approval requests', async () => {
      // Arrange
      const query = new GetPendingApprovalsQuery();

      repository.findPendingApprovals.mockResolvedValue(
        mockPaginatedResult as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
    });

    it('should call repository with correct pagination options', async () => {
      // Arrange
      const query = new GetPendingApprovalsQuery(2, 10);

      repository.findPendingApprovals.mockResolvedValue({
        ...mockPaginatedResult,
        page: 2,
        limit: 10,
      } as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findPendingApprovals).toHaveBeenCalledWith({
        page: 2,
        limit: 10,
        sortBy: 'requestDate',
        sortOrder: 'DESC',
      });
    });

    it('should use default pagination when not provided', async () => {
      // Arrange
      const query = new GetPendingApprovalsQuery();

      repository.findPendingApprovals.mockResolvedValue(
        mockPaginatedResult as any,
      );

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findPendingApprovals).toHaveBeenCalledWith({
        page: 1,
        limit: 20,
        sortBy: 'requestDate',
        sortOrder: 'DESC',
      });
    });

    it('should handle empty results', async () => {
      // Arrange
      const query = new GetPendingApprovalsQuery();

      repository.findPendingApprovals.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      } as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('should sort by requestDate DESC', async () => {
      // Arrange
      const query = new GetPendingApprovalsQuery();

      repository.findPendingApprovals.mockResolvedValue(
        mockPaginatedResult as any,
      );

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findPendingApprovals).toHaveBeenCalledWith(
        expect.objectContaining({
          sortBy: 'requestDate',
          sortOrder: 'DESC',
        }),
      );
    });
  });
});
