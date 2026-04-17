import { GetWithdrawRequestsHandler } from '@core/application/withdraw-request/queries/get-withdraw-requests/get-withdraw-requests.handler';
import { GetWithdrawRequestsQuery } from '@core/application/withdraw-request/queries/get-withdraw-requests/get-withdraw-requests.query';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { Decimal } from 'decimal.js';
import { createMockWithdrawRequestRepository } from '@test/helpers';

describe('GetWithdrawRequestsHandler', () => {
  let handler: GetWithdrawRequestsHandler;
  let repository: ReturnType<typeof createMockWithdrawRequestRepository>;

  const mockRequests = [
    {
      id: 'REQ-00000001',
      accountId: 'ACC-00000001',
      requesterId: 'USR-00000001',
      requester: { firstName: 'John', lastName: 'Doe' },
      requestType: AccountRequestType.FUND_WITHDRAWAL,
      requestDate: new Date('2024-01-15'),
      status: AccountRequestStatus.PENDING_APPROVAL,
      amount: new Decimal('1000'),
      currency: 'USD',
      details: { bankName: 'Test Bank' },
      approverId: null,
      approver: null,
      approvedAt: null,
      rejectionReason: null,
      processedAt: null,
      expiresAt: new Date('2024-02-15'),
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-15'),
    },
    {
      id: 'REQ-00000002',
      accountId: 'ACC-00000002',
      requesterId: 'USR-00000002',
      requester: { firstName: 'Jane', lastName: 'Smith' },
      requestType: AccountRequestType.INVESTMENT_REDEMPTION,
      requestDate: new Date('2024-01-16'),
      status: AccountRequestStatus.APPROVED,
      amount: new Decimal('5000'),
      currency: 'THB',
      details: { instrumentCode: 'AAPL' },
      approverId: 'USR-00000003',
      approver: { firstName: 'Admin', lastName: 'User' },
      approvedAt: new Date('2024-01-17'),
      rejectionReason: null,
      processedAt: null,
      expiresAt: new Date('2024-02-16'),
      createdAt: new Date('2024-01-16'),
      updatedAt: new Date('2024-01-17'),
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
    repository = createMockWithdrawRequestRepository();

    handler = new GetWithdrawRequestsHandler(repository);
  });

  describe('execute', () => {
    it('should return paginated withdraw requests', async () => {
      // Arrange
      const query = new GetWithdrawRequestsQuery({});

      repository.findWithFilters.mockResolvedValue(mockPaginatedResult as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
      expect(result.totalPages).toBe(1);
    });

    it('should map request data correctly', async () => {
      // Arrange
      const query = new GetWithdrawRequestsQuery({});

      repository.findWithFilters.mockResolvedValue(mockPaginatedResult as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      const firstItem = result.data[0];
      expect(firstItem.id).toBe('REQ-00000001');
      expect(firstItem.accountId).toBe('ACC-00000001');
      expect(firstItem.requesterId).toBe('USR-00000001');
      expect(firstItem.requesterName).toBe('John Doe');
      expect(firstItem.requestType).toBe(AccountRequestType.FUND_WITHDRAWAL);
      expect(firstItem.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(firstItem.statusDisplayName).toBe('Pending Approval');
      expect(firstItem.amount).toBe('1000');
      expect(firstItem.currency).toBe('USD');
    });

    it('should pass filters to repository', async () => {
      // Arrange
      const filters = {
        accountId: 'ACC-00000001',
        status: AccountRequestStatus.PENDING_APPROVAL,
        requestType: AccountRequestType.FUND_WITHDRAWAL,
      };
      const query = new GetWithdrawRequestsQuery(filters, 1, 10);

      repository.findWithFilters.mockResolvedValue({
        data: [mockRequests[0]],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      } as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findWithFilters).toHaveBeenCalledWith(
        filters,
        expect.objectContaining({
          page: 1,
          limit: 10,
        }),
      );
    });

    it('should pass sorting options to repository', async () => {
      // Arrange
      const query = new GetWithdrawRequestsQuery({}, 1, 20, 'createdAt', 'ASC');

      repository.findWithFilters.mockResolvedValue(mockPaginatedResult as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findWithFilters).toHaveBeenCalledWith(
        {},
        expect.objectContaining({
          sortBy: 'createdAt',
          sortOrder: 'ASC',
        }),
      );
    });

    it('should handle empty results', async () => {
      // Arrange
      const query = new GetWithdrawRequestsQuery({});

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

    it('should include approver details for approved requests', async () => {
      // Arrange
      const query = new GetWithdrawRequestsQuery({});

      repository.findWithFilters.mockResolvedValue(mockPaginatedResult as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      const approvedItem = result.data[1];
      expect(approvedItem.approverId).toBe('USR-00000003');
      expect(approvedItem.approverName).toBe('Admin User');
      expect(approvedItem.approvedAt).toEqual(new Date('2024-01-17'));
    });

    it('should handle requests without requester', async () => {
      // Arrange
      const requestWithoutRequester = {
        ...mockRequests[0],
        requester: null,
      };

      const query = new GetWithdrawRequestsQuery({});

      repository.findWithFilters.mockResolvedValue({
        data: [requestWithoutRequester],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      } as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data[0].requesterName).toBeUndefined();
    });

    it('should filter by date range', async () => {
      // Arrange
      const fromDate = new Date('2024-01-01');
      const toDate = new Date('2024-01-31');
      const query = new GetWithdrawRequestsQuery({
        fromDate,
        toDate,
      });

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

    it('should filter by multiple statuses', async () => {
      // Arrange
      const query = new GetWithdrawRequestsQuery({
        status: [
          AccountRequestStatus.PENDING_APPROVAL,
          AccountRequestStatus.APPROVED,
        ],
      });

      repository.findWithFilters.mockResolvedValue(mockPaginatedResult as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          status: [
            AccountRequestStatus.PENDING_APPROVAL,
            AccountRequestStatus.APPROVED,
          ],
        }),
        expect.anything(),
      );
    });

    it('should handle requests with null amount and currency', async () => {
      // Arrange
      const requestWithNullAmount = {
        ...mockRequests[0],
        amount: null,
        currency: null,
      };

      const query = new GetWithdrawRequestsQuery({});

      repository.findWithFilters.mockResolvedValue({
        data: [requestWithNullAmount],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      } as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data[0].amount).toBeUndefined();
      expect(result.data[0].currency).toBeUndefined();
    });

    it('should handle requests with null details', async () => {
      // Arrange
      const requestWithNullDetails = {
        ...mockRequests[0],
        details: null,
      };

      const query = new GetWithdrawRequestsQuery({});

      repository.findWithFilters.mockResolvedValue({
        data: [requestWithNullDetails],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      } as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data[0].details).toBeUndefined();
    });
  });
});
