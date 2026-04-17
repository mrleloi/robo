import { GetPendingApprovalsHandler } from '@core/application/portfolio-request/queries/get-pending-approvals/get-pending-approvals.handler';
import { GetPendingApprovalsQuery } from '@core/application/portfolio-request/queries/get-pending-approvals/get-pending-approvals.query';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { AccountRequestStatus } from '@infrastructure/persistence/entities/enums/account-request.enum';

describe('GetPendingApprovalsHandler', () => {
  let handler: GetPendingApprovalsHandler;
  let portfolioRequestRepository: any;

  beforeEach(() => {
    portfolioRequestRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findPendingApprovals: jest.fn(),
    };
    handler = new GetPendingApprovalsHandler(portfolioRequestRepository);
  });

  describe('execute', () => {
    it('should return pending approval requests', async () => {
      const mockRequests = [
        TestBuilder.createPortfolioRequest({
          id: 'req-1',
          status: AccountRequestStatus.PENDING_APPROVAL,
        }),
        TestBuilder.createPortfolioRequest({
          id: 'req-2',
          status: AccountRequestStatus.PENDING_APPROVAL,
        }),
      ];
      const mockResult = {
        data: mockRequests,
        total: 2,
        page: 1,
        limit: 20,
        totalPages: 1,
      };

      portfolioRequestRepository.findPendingApprovals.mockResolvedValue(
        mockResult,
      );

      const query = new GetPendingApprovalsQuery();
      const result = await handler.execute(query);

      expect(
        portfolioRequestRepository.findPendingApprovals,
      ).toHaveBeenCalledWith({
        page: 1,
        limit: 20,
        sortBy: 'requestDate',
        sortOrder: 'DESC',
      });
      expect(result.data).toHaveLength(2);
    });

    it('should use custom pagination', async () => {
      const mockResult = {
        data: [],
        total: 0,
        page: 2,
        limit: 10,
        totalPages: 0,
      };

      portfolioRequestRepository.findPendingApprovals.mockResolvedValue(
        mockResult,
      );

      const query = new GetPendingApprovalsQuery(2, 10);
      await handler.execute(query);

      expect(
        portfolioRequestRepository.findPendingApprovals,
      ).toHaveBeenCalledWith({
        page: 2,
        limit: 10,
        sortBy: 'requestDate',
        sortOrder: 'DESC',
      });
    });

    it('should return empty result when no pending approvals', async () => {
      const mockResult = {
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      };

      portfolioRequestRepository.findPendingApprovals.mockResolvedValue(
        mockResult,
      );

      const query = new GetPendingApprovalsQuery();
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

      portfolioRequestRepository.findPendingApprovals.mockResolvedValue(
        mockResult,
      );

      const query = new GetPendingApprovalsQuery();
      await handler.execute(query);

      expect(
        portfolioRequestRepository.findPendingApprovals,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          sortBy: 'requestDate',
          sortOrder: 'DESC',
        }),
      );
    });
  });
});
