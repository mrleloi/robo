import { GetFundingRequestsHandler } from '@core/application/funding-request/queries/get-funding-requests/get-funding-requests.handler';
import { GetFundingRequestsQuery } from '@core/application/funding-request/queries/get-funding-requests/get-funding-requests.query';
import { AccountRequestStatus } from '@persistence/entities/enums';
import Decimal from 'decimal.js';

describe('GetFundingRequestsHandler', () => {
  let handler: GetFundingRequestsHandler;
  let repository: any;

  const mockRequests = [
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
      status: AccountRequestStatus.APPROVED,
      amount: new Decimal(10000),
      currency: 'USD',
      details: { attachmentName: 'proof2.pdf' },
      createdAt: new Date('2025-01-11'),
    },
  ];

  beforeEach(() => {
    repository = {
      findWithFilters: jest.fn(),
    };

    handler = new GetFundingRequestsHandler(repository);
  });

  describe('execute', () => {
    it('should return paginated list of funding requests', async () => {
      const query = new GetFundingRequestsQuery(
        'user-123',
        undefined,
        undefined,
        undefined,
        undefined,
        1,
        10,
        'createdAt',
        'DESC',
      );

      repository.findWithFilters.mockResolvedValue({
        data: mockRequests,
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

    it('should map request status to display name', async () => {
      const query = new GetFundingRequestsQuery('user-123');

      repository.findWithFilters.mockResolvedValue({
        data: mockRequests,
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      const result = await handler.execute(query);

      expect(result.items[0].statusDisplayName).toBe('Pending Approval');
      expect(result.items[1].statusDisplayName).toBe('Approved');
    });

    it('should filter by account ID', async () => {
      const query = new GetFundingRequestsQuery('user-123', 'ACC-00000001');

      repository.findWithFilters.mockResolvedValue({
        data: [mockRequests[0]],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      await handler.execute(query);

      expect(repository.findWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'ACC-00000001',
        }),
        expect.any(Object),
      );
    });

    it('should filter by status', async () => {
      const query = new GetFundingRequestsQuery(
        'user-123',
        undefined,
        AccountRequestStatus.PENDING_APPROVAL,
      );

      repository.findWithFilters.mockResolvedValue({
        data: [mockRequests[0]],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      await handler.execute(query);

      expect(repository.findWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          status: AccountRequestStatus.PENDING_APPROVAL,
        }),
        expect.any(Object),
      );
    });

    it('should filter by date range', async () => {
      const fromDate = new Date('2025-01-01');
      const toDate = new Date('2025-01-31');

      const query = new GetFundingRequestsQuery(
        'user-123',
        undefined,
        undefined,
        fromDate,
        toDate,
      );

      repository.findWithFilters.mockResolvedValue({
        data: mockRequests,
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      await handler.execute(query);

      expect(repository.findWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          fromDate,
          toDate,
        }),
        expect.any(Object),
      );
    });

    it('should handle empty result', async () => {
      const query = new GetFundingRequestsQuery('user-123');

      repository.findWithFilters.mockResolvedValue({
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

    it('should include attachment name in result', async () => {
      const query = new GetFundingRequestsQuery('user-123');

      repository.findWithFilters.mockResolvedValue({
        data: mockRequests,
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
      const query = new GetFundingRequestsQuery('user-123');

      repository.findWithFilters.mockResolvedValue({
        data: [
          {
            ...mockRequests[0],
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
