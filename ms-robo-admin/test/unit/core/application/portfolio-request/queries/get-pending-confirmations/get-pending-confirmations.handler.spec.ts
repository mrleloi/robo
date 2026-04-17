import { GetPendingConfirmationsHandler } from '@core/application/portfolio-request/queries/get-pending-confirmations/get-pending-confirmations.handler';
import { GetPendingConfirmationsQuery } from '@core/application/portfolio-request/queries/get-pending-confirmations/get-pending-confirmations.query';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import type { PortfolioRequestRepositoryPort } from '@core/application/portfolio-request/ports';
import { createMockPortfolioRequestRepository } from '@test/helpers';

describe('GetPendingConfirmationsHandler', () => {
  let handler: GetPendingConfirmationsHandler;
  let repository: jest.Mocked<PortfolioRequestRepositoryPort>;

  const mockRequests = [
    {
      id: 'REQ-00000001',
      accountId: 'ACC-00000001',
      requesterId: 'USR-00000001',
      requestType: AccountRequestType.PORTFOLIO_CHANGE,
      status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      requestDate: new Date('2024-01-15'),
      details: {
        targetUserId: 'USR-00000002',
      },
      createdAt: new Date('2024-01-15'),
    },
    {
      id: 'REQ-00000002',
      accountId: 'ACC-00000002',
      requesterId: 'USR-00000001',
      requestType: AccountRequestType.PORTFOLIO_CHANGE,
      status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      requestDate: new Date('2024-01-16'),
      details: {
        targetUserId: 'USR-00000002',
      },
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

    handler = new GetPendingConfirmationsHandler(repository);
  });

  describe('execute', () => {
    it('should return paginated pending confirmations for user', async () => {
      // Arrange
      const query = new GetPendingConfirmationsQuery(1);

      repository.findPendingUserConfirmations.mockResolvedValue(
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

    it('should call repository with correct userId and pagination options', async () => {
      // Arrange
      const query = new GetPendingConfirmationsQuery(123, 2, 10);

      repository.findPendingUserConfirmations.mockResolvedValue({
        ...mockPaginatedResult,
        page: 2,
        limit: 10,
      } as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findPendingUserConfirmations).toHaveBeenCalledWith(
        123,
        {
          page: 2,
          limit: 10,
          sortBy: 'requestDate',
          sortOrder: 'DESC',
        },
      );
    });

    it('should use default pagination when not provided', async () => {
      // Arrange
      const query = new GetPendingConfirmationsQuery(1);

      repository.findPendingUserConfirmations.mockResolvedValue(
        mockPaginatedResult as any,
      );

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findPendingUserConfirmations).toHaveBeenCalledWith(1, {
        page: 1,
        limit: 20,
        sortBy: 'requestDate',
        sortOrder: 'DESC',
      });
    });

    it('should handle empty results', async () => {
      // Arrange
      const query = new GetPendingConfirmationsQuery(999);

      repository.findPendingUserConfirmations.mockResolvedValue({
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
      const query = new GetPendingConfirmationsQuery(1);

      repository.findPendingUserConfirmations.mockResolvedValue(
        mockPaginatedResult as any,
      );

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findPendingUserConfirmations).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          sortBy: 'requestDate',
          sortOrder: 'DESC',
        }),
      );
    });
  });
});
