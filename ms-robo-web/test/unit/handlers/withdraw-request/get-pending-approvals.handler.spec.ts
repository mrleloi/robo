import { GetPendingApprovalsHandler } from '@core/application/withdraw-request/queries/get-pending-approvals/get-pending-approvals.handler';
import { GetPendingApprovalsQuery } from '@core/application/withdraw-request/queries/get-pending-approvals/get-pending-approvals.query';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';

describe('GetPendingApprovalsHandler', () => {
  let handler: GetPendingApprovalsHandler;
  let repository: any;

  const mockPendingRequests = [
    {
      id: 'wr-001',
      accountId: 'ACC-00000001',
      requesterId: '123',
      requester: { firstName: 'John', lastName: 'Doe' },
      requestType: AccountRequestType.FUND_WITHDRAWAL,
      requestDate: new Date('2025-01-15'),
      status: AccountRequestStatus.PENDING_APPROVAL,
      amount: 5000,
      currency: 'SGD',
      details: { withdrawalMethod: 'bank_transfer' },
      expiresAt: new Date('2025-01-22'),
      createdAt: new Date('2025-01-15'),
      updatedAt: new Date('2025-01-15'),
    },
    {
      id: 'wr-002',
      accountId: 'ACC-00000002',
      requesterId: '456',
      requester: { firstName: 'Jane', lastName: 'Smith' },
      requestType: AccountRequestType.INVESTMENT_REDEMPTION,
      requestDate: new Date('2025-01-14'),
      status: AccountRequestStatus.PENDING_APPROVAL,
      amount: 10000,
      currency: 'SGD',
      details: null,
      expiresAt: null,
      createdAt: new Date('2025-01-14'),
      updatedAt: null,
    },
  ];

  beforeEach(() => {
    repository = {
      findPendingApprovals: jest.fn(),
    };

    handler = new GetPendingApprovalsHandler(repository);
  });

  describe('execute', () => {
    it('should return pending approvals with pagination', async () => {
      const query = new GetPendingApprovalsQuery(1, 20, 'requestDate', 'DESC');

      repository.findPendingApprovals.mockResolvedValue({
        data: mockPendingRequests,
        total: 2,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      const result = await handler.execute(query);

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
      expect(result.totalPages).toBe(1);
      expect(repository.findPendingApprovals).toHaveBeenCalledWith({
        page: 1,
        limit: 20,
        sortBy: 'requestDate',
        sortOrder: 'DESC',
      });
    });

    it('should map request data correctly', async () => {
      const query = new GetPendingApprovalsQuery();

      repository.findPendingApprovals.mockResolvedValue({
        data: [mockPendingRequests[0]],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      const result = await handler.execute(query);

      expect(result.data[0].id).toBe('wr-001');
      expect(result.data[0].accountId).toBe('ACC-00000001');
      expect(result.data[0].requesterName).toBe('John Doe');
      expect(result.data[0].requestType).toBe(
        AccountRequestType.FUND_WITHDRAWAL,
      );
      expect(result.data[0].status).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.data[0].amount).toBe('5000');
      expect(result.data[0].currency).toBe('SGD');
    });

    it('should handle requests without requester info', async () => {
      const query = new GetPendingApprovalsQuery();

      const requestWithoutRequester = {
        ...mockPendingRequests[0],
        requester: null,
        requesterId: null,
      };

      repository.findPendingApprovals.mockResolvedValue({
        data: [requestWithoutRequester],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      const result = await handler.execute(query);

      expect(result.data[0].requesterId).toBe('');
      expect(result.data[0].requesterName).toBeUndefined();
    });

    it('should return empty array when no pending approvals', async () => {
      const query = new GetPendingApprovalsQuery();

      repository.findPendingApprovals.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      });

      const result = await handler.execute(query);

      expect(result.data).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('should use default query parameters', async () => {
      const query = new GetPendingApprovalsQuery();

      repository.findPendingApprovals.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      });

      await handler.execute(query);

      expect(repository.findPendingApprovals).toHaveBeenCalledWith({
        page: 1,
        limit: 20,
        sortBy: 'requestDate',
        sortOrder: 'DESC',
      });
    });

    it('should handle partial requester name', async () => {
      const query = new GetPendingApprovalsQuery();

      const requestWithPartialName = {
        ...mockPendingRequests[0],
        requester: { firstName: 'John', lastName: null },
      };

      repository.findPendingApprovals.mockResolvedValue({
        data: [requestWithPartialName],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      const result = await handler.execute(query);

      expect(result.data[0].requesterName).toBe('John');
    });
  });
});
