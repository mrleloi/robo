import { GetWithdrawRequestsHandler } from '@core/application/withdraw-request/queries/get-withdraw-requests/get-withdraw-requests.handler';
import { GetWithdrawRequestsQuery } from '@core/application/withdraw-request/queries/get-withdraw-requests/get-withdraw-requests.query';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@infrastructure/persistence/entities/enums/account-request.enum';

describe('GetWithdrawRequestsHandler', () => {
  let handler: GetWithdrawRequestsHandler;
  let repository: any;

  beforeEach(() => {
    repository = {
      ...RepositoryMockFactory.createMockRepository(),
      findWithFilters: jest.fn(),
    };
    handler = new GetWithdrawRequestsHandler(repository);
  });

  describe('execute', () => {
    it('should return paginated withdraw requests', async () => {
      const mockRequests = [
        {
          id: 'wr-1',
          accountId: 'acc-1',
          requesterId: 'user-1',
          requestType: AccountRequestType.FUND_WITHDRAWAL,
          requestDate: new Date(),
          status: AccountRequestStatus.PENDING_APPROVAL,
          amount: '1000.00',
          currency: 'USD',
          createdAt: new Date(),
        },
      ];

      repository.findWithFilters.mockResolvedValue({
        data: mockRequests,
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      const query = new GetWithdrawRequestsQuery({});
      const result = await handler.execute(query);

      expect(repository.findWithFilters).toHaveBeenCalled();
      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('should filter by account ID', async () => {
      repository.findWithFilters.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      });

      const query = new GetWithdrawRequestsQuery({ accountId: 'acc-123' });
      await handler.execute(query);

      expect(repository.findWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({ accountId: 'acc-123' }),
        expect.any(Object),
      );
    });

    it('should filter by status', async () => {
      repository.findWithFilters.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      });

      const query = new GetWithdrawRequestsQuery({
        status: AccountRequestStatus.PENDING_APPROVAL,
      });
      await handler.execute(query);

      expect(repository.findWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          status: AccountRequestStatus.PENDING_APPROVAL,
        }),
        expect.any(Object),
      );
    });

    it('should filter by request type', async () => {
      repository.findWithFilters.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      });

      const query = new GetWithdrawRequestsQuery({
        requestType: AccountRequestType.FUND_WITHDRAWAL,
      });
      await handler.execute(query);

      expect(repository.findWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          requestType: AccountRequestType.FUND_WITHDRAWAL,
        }),
        expect.any(Object),
      );
    });

    it('should use pagination options', async () => {
      repository.findWithFilters.mockResolvedValue({
        data: [],
        total: 0,
        page: 2,
        limit: 10,
        totalPages: 0,
      });

      const query = new GetWithdrawRequestsQuery(
        {},
        2,
        10,
        'requestDate',
        'ASC',
      );
      await handler.execute(query);

      expect(repository.findWithFilters).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          page: 2,
          limit: 10,
          sortBy: 'requestDate',
          sortOrder: 'ASC',
        }),
      );
    });

    it('should map requester name from requester object', async () => {
      const mockRequests = [
        {
          id: 'wr-1',
          accountId: 'acc-1',
          requesterId: 'user-1',
          requester: { firstName: 'John', lastName: 'Doe' },
          requestType: AccountRequestType.FUND_WITHDRAWAL,
          requestDate: new Date(),
          status: AccountRequestStatus.PENDING_APPROVAL,
          createdAt: new Date(),
        },
      ];

      repository.findWithFilters.mockResolvedValue({
        data: mockRequests,
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      const query = new GetWithdrawRequestsQuery({});
      const result = await handler.execute(query);

      expect(result.data[0].requesterName).toBe('John Doe');
    });

    it('should return empty when no requests found', async () => {
      repository.findWithFilters.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      });

      const query = new GetWithdrawRequestsQuery({});
      const result = await handler.execute(query);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });
  });
});
