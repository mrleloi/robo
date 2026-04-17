import { GetPortfolioRequestsHandler } from '@core/application/portfolio-request/queries/get-portfolio-requests/get-portfolio-requests.handler';
import { GetPortfolioRequestsQuery } from '@core/application/portfolio-request/queries/get-portfolio-requests/get-portfolio-requests.query';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import type { PortfolioRequestRepositoryPort } from '@core/application/portfolio-request/ports';
import { createMockPortfolioRequestRepository } from '@test/helpers';

describe('GetPortfolioRequestsHandler', () => {
  let handler: GetPortfolioRequestsHandler;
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
      status: AccountRequestStatus.APPROVED,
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

    handler = new GetPortfolioRequestsHandler(repository);
  });

  describe('execute', () => {
    it('should return paginated portfolio requests', async () => {
      // Arrange
      const query = new GetPortfolioRequestsQuery();

      repository.findWithFilters.mockResolvedValue(mockPaginatedResult as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
    });

    it('should pass filters to repository', async () => {
      // Arrange
      const query = new GetPortfolioRequestsQuery(
        'ACC-00000001', // accountId
        undefined, // requesterId
        undefined, // targetUserId
        AccountRequestType.PORTFOLIO_ASSIGNMENT, // requestType
        AccountRequestStatus.PENDING_APPROVAL, // status
      );

      repository.findWithFilters.mockResolvedValue(mockPaginatedResult as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'ACC-00000001',
          status: AccountRequestStatus.PENDING_APPROVAL,
          requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT,
        }),
        expect.anything(),
      );
    });

    it('should pass pagination options to repository', async () => {
      // Arrange
      const query = new GetPortfolioRequestsQuery(
        undefined, // accountId
        undefined, // requesterId
        undefined, // targetUserId
        undefined, // requestType
        undefined, // status
        undefined, // initiatedBy
        undefined, // fromDate
        undefined, // toDate
        2, // page
        10, // limit
        'createdAt', // sortBy
        'ASC', // sortOrder
      );

      repository.findWithFilters.mockResolvedValue({
        ...mockPaginatedResult,
        page: 2,
        limit: 10,
      } as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findWithFilters).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          page: 2,
          limit: 10,
          sortBy: 'createdAt',
          sortOrder: 'ASC',
        }),
      );
    });

    it('should handle empty results', async () => {
      // Arrange
      const query = new GetPortfolioRequestsQuery();

      repository.findWithFilters.mockResolvedValue({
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

    it('should filter by date range', async () => {
      // Arrange
      const fromDate = new Date('2024-01-01');
      const toDate = new Date('2024-01-31');
      const query = new GetPortfolioRequestsQuery(
        undefined, // accountId
        undefined, // requesterId
        undefined, // targetUserId
        undefined, // requestType
        undefined, // status
        undefined, // initiatedBy
        fromDate, // fromDate
        toDate, // toDate
      );

      repository.findWithFilters.mockResolvedValue(mockPaginatedResult as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          fromDate,
          toDate,
        }),
        expect.anything(),
      );
    });

    it('should filter by requesterId', async () => {
      // Arrange
      const query = new GetPortfolioRequestsQuery(
        undefined, // accountId
        1, // requesterId (numeric)
      );

      repository.findWithFilters.mockResolvedValue({
        data: [mockRequests[0]],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      } as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          requesterId: 1,
        }),
        expect.anything(),
      );
    });

    it('should filter by targetUserId', async () => {
      // Arrange
      const query = new GetPortfolioRequestsQuery(
        undefined, // accountId
        undefined, // requesterId
        2, // targetUserId (numeric)
      );

      repository.findWithFilters.mockResolvedValue(mockPaginatedResult as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          targetUserId: 2,
        }),
        expect.anything(),
      );
    });
  });
});
