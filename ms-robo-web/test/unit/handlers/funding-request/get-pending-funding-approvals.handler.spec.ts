import { GetPendingFundingApprovalsHandler } from '@core/application/funding-request/queries/get-pending-funding-approvals/get-pending-funding-approvals.handler';
import { GetPendingFundingApprovalsQuery } from '@core/application/funding-request/queries/get-pending-funding-approvals/get-pending-funding-approvals.query';
import { AccountRequestStatus } from '@persistence/entities/enums';
import Decimal from 'decimal.js';

describe('GetPendingFundingApprovalsHandler', () => {
  let handler: GetPendingFundingApprovalsHandler;
  let repository: any;

  const mockPendingRequests = [
    {
      id: 'fr-1',
      accountId: 'ACC-00000001',
      account: { name: 'John Account' },
      requestDate: new Date('2025-01-10'),
      status: AccountRequestStatus.PENDING_APPROVAL,
      amount: new Decimal(5000),
      currency: 'SGD',
      details: { attachmentName: 'proof1.pdf' },
      createdAt: new Date('2025-01-10'),
    },
    {
      id: 'fr-2',
      accountId: 'ACC-00000002',
      account: { name: 'Jane Account' },
      requestDate: new Date('2025-01-11'),
      status: AccountRequestStatus.PENDING_APPROVAL,
      amount: new Decimal(10000),
      currency: 'USD',
      details: { attachmentName: 'proof2.pdf' },
      createdAt: new Date('2025-01-11'),
    },
  ];

  beforeEach(() => {
    repository = {
      findPendingApprovals: jest.fn(),
    };

    handler = new GetPendingFundingApprovalsHandler(repository);
  });

  describe('execute', () => {
    it('should return paginated list of pending funding requests', async () => {
      const query = new GetPendingFundingApprovalsQuery(
        1,
        10,
        'createdAt',
        'DESC',
      );

      repository.findPendingApprovals.mockResolvedValue({
        data: mockPendingRequests,
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      const result = await handler.execute(query);

      expect(result.items).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
      expect(result.totalPages).toBe(1);
    });

    it('should only return requests with PENDING_APPROVAL status', async () => {
      const query = new GetPendingFundingApprovalsQuery(1, 10);

      repository.findPendingApprovals.mockResolvedValue({
        data: mockPendingRequests,
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      const result = await handler.execute(query);

      result.items.forEach((item) => {
        expect(item.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
      });
    });

    it('should map status to display name', async () => {
      const query = new GetPendingFundingApprovalsQuery(1, 10);

      repository.findPendingApprovals.mockResolvedValue({
        data: mockPendingRequests,
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      const result = await handler.execute(query);

      result.items.forEach((item) => {
        expect(item.statusDisplayName).toBe('Pending Approval');
      });
    });

    it('should handle empty result', async () => {
      const query = new GetPendingFundingApprovalsQuery(1, 10);

      repository.findPendingApprovals.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      const result = await handler.execute(query);

      expect(result.items).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('should pass pagination parameters to repository', async () => {
      const query = new GetPendingFundingApprovalsQuery(
        2,
        20,
        'requestDate',
        'ASC',
      );

      repository.findPendingApprovals.mockResolvedValue({
        data: [],
        total: 0,
        page: 2,
        limit: 20,
        totalPages: 0,
      });

      await handler.execute(query);

      expect(repository.findPendingApprovals).toHaveBeenCalledWith({
        page: 2,
        limit: 20,
        sortBy: 'requestDate',
        sortOrder: 'ASC',
      });
    });

    it('should include attachment name from details', async () => {
      const query = new GetPendingFundingApprovalsQuery(1, 10);

      repository.findPendingApprovals.mockResolvedValue({
        data: mockPendingRequests,
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      const result = await handler.execute(query);

      expect(result.items[0].attachmentName).toBe('proof1.pdf');
      expect(result.items[1].attachmentName).toBe('proof2.pdf');
    });

    it('should handle request without account', async () => {
      const query = new GetPendingFundingApprovalsQuery(1, 10);

      repository.findPendingApprovals.mockResolvedValue({
        data: [
          {
            ...mockPendingRequests[0],
            account: null,
          },
        ],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      const result = await handler.execute(query);

      expect(result.items[0].accountName).toBeUndefined();
    });
  });
});
