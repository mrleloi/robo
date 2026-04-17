import { GetPortfolioRequestHandler } from '@core/application/portfolio-request/queries/get-portfolio-request/get-portfolio-request.handler';
import { GetPortfolioRequestQuery } from '@core/application/portfolio-request/queries/get-portfolio-request/get-portfolio-request.query';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { PortfolioRequestNotFoundError } from '@core/domain/portfolio-request/errors';

describe('GetPortfolioRequestHandler', () => {
  let handler: GetPortfolioRequestHandler;
  let portfolioRequestRepository: any;

  beforeEach(() => {
    portfolioRequestRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
    };
    handler = new GetPortfolioRequestHandler(portfolioRequestRepository);
  });

  describe('execute', () => {
    it('should return portfolio request when found', async () => {
      const mockRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
      });

      portfolioRequestRepository.findById.mockResolvedValue(mockRequest);

      const query = new GetPortfolioRequestQuery('req-123');
      const result = await handler.execute(query);

      expect(portfolioRequestRepository.findById).toHaveBeenCalledWith(
        'req-123',
      );
      expect(result.id).toBe('req-123');
    });

    it('should throw PortfolioRequestNotFoundError when request does not exist', async () => {
      portfolioRequestRepository.findById.mockResolvedValue(null);

      const query = new GetPortfolioRequestQuery('non-existent');

      await expect(handler.execute(query)).rejects.toThrow(
        PortfolioRequestNotFoundError,
      );
    });

    it('should return request with all details', async () => {
      const mockRequest = TestBuilder.createPortfolioRequest({
        id: 'req-456',
        accountId: 'acc-123',
        details: {
          requestType: 'change',
          initiatedBy: 'admin',
          submissionId: 'sub-123',
          currentPortfolioId: 'ptf-old',
          currentRiskLevel: 'low',
          suggestedPortfolioId: 'ptf-new',
          suggestedRiskLevel: 'medium',
          riskProfile: {
            type: 'BALANCED',
            score: 40,
            isOverridden: false,
          },
        },
      });

      portfolioRequestRepository.findById.mockResolvedValue(mockRequest);

      const query = new GetPortfolioRequestQuery('req-456');
      const result = await handler.execute(query);

      expect(result.accountId).toBe('acc-123');
      const details = result.details as any;
      expect(details.requestType).toBe('change');
      expect(details.initiatedBy).toBe('admin');
    });
  });
});
