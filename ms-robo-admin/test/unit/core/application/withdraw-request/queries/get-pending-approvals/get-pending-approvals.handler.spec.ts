import { GetPendingApprovalsHandler } from '@core/application/withdraw-request/queries/get-pending-approvals/get-pending-approvals.handler';
import { GetPendingApprovalsQuery } from '@core/application/withdraw-request/queries/get-pending-approvals/get-pending-approvals.query';
import { GetWithdrawRequestsResult } from '@core/application/withdraw-request/queries/get-withdraw-requests/get-withdraw-requests.result';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { Decimal } from 'decimal.js';
import { createMockWithdrawRequestRepository } from '@test/helpers';

describe('GetPendingApprovalsHandler', () => {
  let handler: GetPendingApprovalsHandler;
  let repository: ReturnType<typeof createMockWithdrawRequestRepository>;

  const mockPendingRequests = [
    {
      id: 'REQ-00000001',
      accountId: 'ACC-00000001',
      requesterId: 'USR-00000001',
      requester: {
        firstName: 'John',
        lastName: 'Doe',
      },
      requestType: AccountRequestType.FUND_WITHDRAWAL,
      requestDate: new Date('2024-01-15'),
      status: AccountRequestStatus.PENDING_APPROVAL,
      amount: new Decimal(5000),
      currency: 'SGD',
      details: { bankName: 'Test Bank' },
      expiresAt: new Date('2024-01-22'),
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-15'),
    },
    {
      id: 'REQ-00000002',
      accountId: 'ACC-00000002',
      requesterId: 'USR-00000002',
      requester: {
        firstName: 'Jane',
        lastName: 'Smith',
      },
      requestType: AccountRequestType.INVESTMENT_REDEMPTION,
      requestDate: new Date('2024-01-16'),
      status: AccountRequestStatus.PENDING_APPROVAL,
      amount: new Decimal(10000),
      currency: 'SGD',
      details: {},
      expiresAt: null,
      createdAt: new Date('2024-01-16'),
      updatedAt: null,
    },
  ];

  beforeEach(() => {
    repository = createMockWithdrawRequestRepository();

    handler = new GetPendingApprovalsHandler(repository);
  });

  describe('execute', () => {
    it('should return pending approval requests', async () => {
      // Arrange
      const query = new GetPendingApprovalsQuery();
      repository.findPendingApprovals.mockResolvedValue({
        data: mockPendingRequests as any[],
        total: 2,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeInstanceOf(GetWithdrawRequestsResult);
      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
    });

    it('should pass pagination parameters to repository', async () => {
      // Arrange
      const query = new GetPendingApprovalsQuery(2, 10, 'createdAt', 'ASC');
      repository.findPendingApprovals.mockResolvedValue({
        data: [],
        total: 0,
        page: 2,
        limit: 10,
        totalPages: 0,
      });

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findPendingApprovals).toHaveBeenCalledWith({
        page: 2,
        limit: 10,
        sortBy: 'createdAt',
        sortOrder: 'ASC',
      });
    });

    it('should map request data to list items', async () => {
      // Arrange
      const query = new GetPendingApprovalsQuery();
      repository.findPendingApprovals.mockResolvedValue({
        data: [mockPendingRequests[0]] as any[],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      const item = result.data[0];
      expect(item.id).toBe('REQ-00000001');
      expect(item.accountId).toBe('ACC-00000001');
      expect(item.requesterId).toBe('USR-00000001');
      expect(item.requesterName).toBe('John Doe');
      expect(item.requestType).toBe(AccountRequestType.FUND_WITHDRAWAL);
      expect(item.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(item.statusDisplayName).toBe('Pending Approval');
      expect(item.amount).toBe('5000');
      expect(item.currency).toBe('SGD');
    });

    it('should handle request without requester', async () => {
      // Arrange
      const requestWithoutRequester = {
        ...mockPendingRequests[0],
        requester: null,
      };
      const query = new GetPendingApprovalsQuery();
      repository.findPendingApprovals.mockResolvedValue({
        data: [requestWithoutRequester] as any[],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data[0].requesterName).toBeUndefined();
    });

    it('should return empty list when no pending approvals', async () => {
      // Arrange
      const query = new GetPendingApprovalsQuery();
      repository.findPendingApprovals.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('should use default query parameters', async () => {
      // Arrange
      const query = new GetPendingApprovalsQuery();
      repository.findPendingApprovals.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      });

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

    it('should handle request with null amount', async () => {
      // Arrange
      const requestWithNullAmount = {
        ...mockPendingRequests[0],
        amount: null,
      };
      const query = new GetPendingApprovalsQuery();
      repository.findPendingApprovals.mockResolvedValue({
        data: [requestWithNullAmount] as any[],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data[0].amount).toBeUndefined();
    });

    it('should handle request with null currency', async () => {
      // Arrange
      const requestWithNullCurrency = {
        ...mockPendingRequests[0],
        currency: null,
      };
      const query = new GetPendingApprovalsQuery();
      repository.findPendingApprovals.mockResolvedValue({
        data: [requestWithNullCurrency] as any[],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data[0].currency).toBeUndefined();
    });
  });
});
