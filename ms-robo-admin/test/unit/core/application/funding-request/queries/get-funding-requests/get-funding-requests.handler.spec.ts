import { GetFundingRequestsHandler } from '@core/application/funding-request/queries/get-funding-requests/get-funding-requests.handler';
import { GetFundingRequestsQuery } from '@core/application/funding-request/queries/get-funding-requests/get-funding-requests.query';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { Decimal } from 'decimal.js';
import { createMockFundingRequestRepository } from '@test/helpers';

describe('GetFundingRequestsHandler', () => {
  let handler: GetFundingRequestsHandler;
  let repository: ReturnType<typeof createMockFundingRequestRepository>;

  const mockRequestDate = new Date('2024-01-15');
  const mockCreatedAt = new Date('2024-01-15');

  const createMockRequest = (
    id: string,
    status: AccountRequestStatus,
    amount: number,
  ) => ({
    id,
    accountId: 'ACC-00000001',
    account: {
      id: 'ACC-00000001',
      name: 'Test Account',
    },
    requesterId: 'USR-00000001',
    requester: {
      id: 'USR-00000001',
      firstName: 'John',
      lastName: 'Doe',
    },
    requestDate: mockRequestDate,
    status,
    requestType: AccountRequestType.FUND_DEPOSIT,
    amount: new Decimal(amount),
    currency: 'SGD',
    details: {
      attachmentKey: `funding-requests/USR-00000001/${id}.pdf`,
      attachmentName: `${id}.pdf`,
      attachmentType: 'application/pdf',
      attachmentSize: 1024,
    },
    createdAt: mockCreatedAt,
    updatedAt: null,
  });

  const mockPaginatedResult = {
    data: [
      createMockRequest(
        'REQ-00000001',
        AccountRequestStatus.PENDING_APPROVAL,
        10000,
      ),
      createMockRequest('REQ-00000002', AccountRequestStatus.APPROVED, 5000),
    ],
    total: 2,
    page: 1,
    limit: 10,
    totalPages: 1,
  };

  beforeEach(() => {
    repository = createMockFundingRequestRepository();

    handler = new GetFundingRequestsHandler(repository);
  });

  describe('execute', () => {
    it('should return paginated list of funding requests', async () => {
      // Arrange
      const query = new GetFundingRequestsQuery('USR-00000001');
      repository.findWithFilters.mockResolvedValue(mockPaginatedResult as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result.items).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
      expect(result.totalPages).toBe(1);
    });

    it('should apply filters correctly', async () => {
      // Arrange
      const fromDate = new Date('2024-01-01');
      const toDate = new Date('2024-12-31');
      const query = new GetFundingRequestsQuery(
        'USR-00000001',
        'ACC-00000001',
        AccountRequestStatus.PENDING_APPROVAL,
        fromDate,
        toDate,
        1,
        20,
        'requestDate',
        'DESC',
      );
      repository.findWithFilters.mockResolvedValue(mockPaginatedResult as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findWithFilters).toHaveBeenCalledWith(
        {
          requesterId: 'USR-00000001',
          accountId: 'ACC-00000001',
          status: AccountRequestStatus.PENDING_APPROVAL,
          fromDate,
          toDate,
        },
        {
          page: 1,
          limit: 20,
          sortBy: 'requestDate',
          sortOrder: 'DESC',
        },
      );
    });

    it('should return empty list when no requests found', async () => {
      // Arrange
      const query = new GetFundingRequestsQuery('USR-00000001');
      repository.findWithFilters.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.items).toHaveLength(0);
      expect(result.total).toBe(0);
      expect(result.totalPages).toBe(0);
    });

    it('should include correct pagination metadata', async () => {
      // Arrange
      const query = new GetFundingRequestsQuery(
        'USR-00000001',
        undefined,
        undefined,
        undefined,
        undefined,
        2,
        5,
      );
      repository.findWithFilters.mockResolvedValue({
        data: [
          createMockRequest(
            'REQ-00000006',
            AccountRequestStatus.COMPLETED,
            3000,
          ),
        ],
        total: 6,
        page: 2,
        limit: 5,
        totalPages: 2,
      } as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.page).toBe(2);
      expect(result.limit).toBe(5);
      expect(result.total).toBe(6);
      expect(result.totalPages).toBe(2);
    });

    it('should map request data to list items correctly', async () => {
      // Arrange
      const query = new GetFundingRequestsQuery('USR-00000001');
      repository.findWithFilters.mockResolvedValue(mockPaginatedResult as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      const firstItem = result.items[0];
      expect(firstItem.id).toBe('REQ-00000001');
      expect(firstItem.accountId).toBe('ACC-00000001');
      expect(firstItem.accountName).toBe('Test Account');
      expect(firstItem.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(firstItem.statusDisplayName).toBe('Pending Approval');
      expect(firstItem.amount).toBe('10000');
      expect(firstItem.currency).toBe('SGD');
      expect(firstItem.attachmentName).toBe('REQ-00000001.pdf');
    });

    it('should handle requests without account relation', async () => {
      // Arrange
      const query = new GetFundingRequestsQuery('USR-00000001');
      const requestWithoutAccount = {
        ...createMockRequest(
          'REQ-00000001',
          AccountRequestStatus.PENDING_APPROVAL,
          10000,
        ),
        account: null,
      };
      repository.findWithFilters.mockResolvedValue({
        data: [requestWithoutAccount],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      } as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.items[0].accountName).toBeUndefined();
    });

    it('should handle requests without details', async () => {
      // Arrange
      const query = new GetFundingRequestsQuery('USR-00000001');
      const requestWithoutDetails = {
        ...createMockRequest(
          'REQ-00000001',
          AccountRequestStatus.PENDING_APPROVAL,
          10000,
        ),
        details: undefined,
      };
      repository.findWithFilters.mockResolvedValue({
        data: [requestWithoutDetails],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      } as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.items[0].attachmentName).toBeUndefined();
    });
  });
});
