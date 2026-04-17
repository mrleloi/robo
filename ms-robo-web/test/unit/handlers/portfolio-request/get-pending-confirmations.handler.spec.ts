import { GetPendingConfirmationsHandler } from '@core/application/portfolio-request/queries/get-pending-confirmations/get-pending-confirmations.handler';
import { GetPendingConfirmationsQuery } from '@core/application/portfolio-request/queries/get-pending-confirmations/get-pending-confirmations.query';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { AccountRequestStatus } from '@infrastructure/persistence/entities/enums/account-request.enum';

describe('GetPendingConfirmationsHandler', () => {
  let handler: GetPendingConfirmationsHandler;
  let portfolioRequestRepository: any;

  beforeEach(() => {
    portfolioRequestRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findPendingUserConfirmations: jest.fn(),
    };
    handler = new GetPendingConfirmationsHandler(portfolioRequestRepository);
  });

  describe('execute', () => {
    it('should return pending user confirmations for specific user', async () => {
      const mockRequests = [
        TestBuilder.createPortfolioRequest({
          id: 'req-1',
          status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
          details: {
            targetUserId: 123,
            initiatedBy: 'admin',
          },
        }),
      ];
      const mockResult = {
        data: mockRequests,
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      };

      portfolioRequestRepository.findPendingUserConfirmations.mockResolvedValue(
        mockResult,
      );

      const query = new GetPendingConfirmationsQuery(123);
      const result = await handler.execute(query);

      expect(
        portfolioRequestRepository.findPendingUserConfirmations,
      ).toHaveBeenCalledWith(123, {
        page: 1,
        limit: 20,
        sortBy: 'requestDate',
        sortOrder: 'DESC',
      });
      expect(result.data).toHaveLength(1);
    });

    it('should use custom pagination', async () => {
      const mockResult = {
        data: [],
        total: 0,
        page: 3,
        limit: 5,
        totalPages: 0,
      };

      portfolioRequestRepository.findPendingUserConfirmations.mockResolvedValue(
        mockResult,
      );

      const query = new GetPendingConfirmationsQuery(456, 3, 5);
      await handler.execute(query);

      expect(
        portfolioRequestRepository.findPendingUserConfirmations,
      ).toHaveBeenCalledWith(456, {
        page: 3,
        limit: 5,
        sortBy: 'requestDate',
        sortOrder: 'DESC',
      });
    });

    it('should return empty result when no pending confirmations', async () => {
      const mockResult = {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      };

      portfolioRequestRepository.findPendingUserConfirmations.mockResolvedValue(
        mockResult,
      );

      const query = new GetPendingConfirmationsQuery(789);
      const result = await handler.execute(query);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should sort by request date descending by default', async () => {
      const mockResult = {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      };

      portfolioRequestRepository.findPendingUserConfirmations.mockResolvedValue(
        mockResult,
      );

      const query = new GetPendingConfirmationsQuery(123);
      await handler.execute(query);

      expect(
        portfolioRequestRepository.findPendingUserConfirmations,
      ).toHaveBeenCalledWith(
        123,
        expect.objectContaining({
          sortBy: 'requestDate',
          sortOrder: 'DESC',
        }),
      );
    });
  });
});
