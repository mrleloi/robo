import { GetPortfolioRequestsHandler } from '@core/application/portfolio-request/queries/get-portfolio-requests/get-portfolio-requests.handler';
import { GetPortfolioRequestsQuery } from '@core/application/portfolio-request/queries/get-portfolio-requests/get-portfolio-requests.query';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@infrastructure/persistence/entities/enums/account-request.enum';

describe('GetPortfolioRequestsHandler', () => {
  let handler: GetPortfolioRequestsHandler;
  let portfolioRequestRepository: any;

  beforeEach(() => {
    portfolioRequestRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findWithFilters: jest.fn(),
    };
    handler = new GetPortfolioRequestsHandler(portfolioRequestRepository);
  });

  describe('execute', () => {
    it('should return paginated portfolio requests', async () => {
      const mockRequests = [
        TestBuilder.createPortfolioRequest({ id: 'req-1' }),
        TestBuilder.createPortfolioRequest({ id: 'req-2' }),
      ];
      const mockResult = {
        data: mockRequests,
        total: 2,
        page: 1,
        limit: 20,
        totalPages: 1,
      };

      portfolioRequestRepository.findWithFilters.mockResolvedValue(mockResult);

      const query = new GetPortfolioRequestsQuery();
      const result = await handler.execute(query);

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
    });

    it('should filter by account ID', async () => {
      const mockResult = {
        data: [TestBuilder.createPortfolioRequest({ accountId: 'acc-123' })],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      };

      portfolioRequestRepository.findWithFilters.mockResolvedValue(mockResult);

      const query = new GetPortfolioRequestsQuery('acc-123');
      await handler.execute(query);

      expect(portfolioRequestRepository.findWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({ accountId: 'acc-123' }),
        expect.any(Object),
      );
    });

    it('should filter by status', async () => {
      const mockResult = {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      };

      portfolioRequestRepository.findWithFilters.mockResolvedValue(mockResult);

      const query = new GetPortfolioRequestsQuery(
        undefined,
        undefined,
        undefined,
        undefined,
        AccountRequestStatus.PENDING_APPROVAL,
      );
      await handler.execute(query);

      expect(portfolioRequestRepository.findWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          status: AccountRequestStatus.PENDING_APPROVAL,
        }),
        expect.any(Object),
      );
    });

    it('should filter by request type', async () => {
      const mockResult = {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      };

      portfolioRequestRepository.findWithFilters.mockResolvedValue(mockResult);

      const query = new GetPortfolioRequestsQuery(
        undefined,
        undefined,
        undefined,
        AccountRequestType.PORTFOLIO_CHANGE,
      );
      await handler.execute(query);

      expect(portfolioRequestRepository.findWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          requestType: AccountRequestType.PORTFOLIO_CHANGE,
        }),
        expect.any(Object),
      );
    });

    it('should filter by initiatedBy', async () => {
      const mockResult = {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      };

      portfolioRequestRepository.findWithFilters.mockResolvedValue(mockResult);

      const query = new GetPortfolioRequestsQuery(
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        'admin',
      );
      await handler.execute(query);

      expect(portfolioRequestRepository.findWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({ initiatedBy: 'admin' }),
        expect.any(Object),
      );
    });

    it('should use pagination options', async () => {
      const mockResult = {
        data: [],
        total: 0,
        page: 2,
        limit: 10,
        totalPages: 0,
      };

      portfolioRequestRepository.findWithFilters.mockResolvedValue(mockResult);

      const query = new GetPortfolioRequestsQuery(
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        2,
        10,
        'requestDate',
        'ASC',
      );
      await handler.execute(query);

      expect(portfolioRequestRepository.findWithFilters).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          page: 2,
          limit: 10,
          sortBy: 'requestDate',
          sortOrder: 'ASC',
        }),
      );
    });

    it('should return empty result when no requests found', async () => {
      const mockResult = {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      };

      portfolioRequestRepository.findWithFilters.mockResolvedValue(mockResult);

      const query = new GetPortfolioRequestsQuery();
      const result = await handler.execute(query);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });
  });
});
