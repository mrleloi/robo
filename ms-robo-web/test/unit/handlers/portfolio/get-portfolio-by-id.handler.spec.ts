import { GetPortfolioByIdHandler } from '@core/application/portfolio/queries/get-portfolio-by-id/get-portfolio-by-id.handler';
import { GetPortfolioByIdQuery } from '@core/application/portfolio/queries/get-portfolio-by-id/get-portfolio-by-id.query';
import {
  PortfolioNotFoundError,
  PortfolioAccessDeniedError,
} from '@core/domain/portfolio/errors';

describe('GetPortfolioByIdHandler', () => {
  let handler: GetPortfolioByIdHandler;
  let portfolioRepository: any;

  const mockPortfolio = {
    id: 'portfolio-123',
    name: 'My Portfolio',
    description: 'Investment portfolio',
    riskLevel: 'moderate',
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-15'),
  };

  const mockPortfolioWithRequestStatus = {
    portfolio: mockPortfolio,
    requestId: undefined,
    requestStatus: undefined,
    submission: undefined,
    details: [],
  };

  beforeEach(() => {
    portfolioRepository = {
      isOwner: jest.fn(),
      findById: jest.fn(),
      findByIdWithRequestStatus: jest.fn(),
    };

    handler = new GetPortfolioByIdHandler(portfolioRepository);
  });

  describe('execute', () => {
    it('should return portfolio with request status for owner', async () => {
      const query = new GetPortfolioByIdQuery('portfolio-123', 'user-123');

      portfolioRepository.isOwner.mockResolvedValue(true);
      portfolioRepository.findByIdWithRequestStatus.mockResolvedValue(
        mockPortfolioWithRequestStatus,
      );

      const result = await handler.execute(query);

      expect(result.portfolio.id).toBe('portfolio-123');
      expect(result.portfolio.name).toBe('My Portfolio');
      expect(portfolioRepository.isOwner).toHaveBeenCalledWith(
        'portfolio-123',
        'user-123',
      );
      expect(
        portfolioRepository.findByIdWithRequestStatus,
      ).toHaveBeenCalledWith('portfolio-123');
    });

    it('should return portfolio with request info when present', async () => {
      const query = new GetPortfolioByIdQuery('portfolio-123', 'user-123');

      const portfolioWithRequest = {
        portfolio: mockPortfolio,
        requestId: 'req-123',
        requestStatus: 'pending_approval',
        submission: {
          id: 'sub-123',
          questionGoal: 'Investment goal',
          answerDate: new Date('2025-01-10'),
        },
        details: [],
      };

      portfolioRepository.isOwner.mockResolvedValue(true);
      portfolioRepository.findByIdWithRequestStatus.mockResolvedValue(
        portfolioWithRequest,
      );

      const result = await handler.execute(query);

      expect(result.requestId).toBe('req-123');
      expect(result.requestStatus).toBe('pending_approval');
      expect(result.submission?.id).toBe('sub-123');
    });

    it('should throw PortfolioNotFoundError when portfolio does not exist', async () => {
      const query = new GetPortfolioByIdQuery(
        'portfolio-nonexistent',
        'user-123',
      );

      portfolioRepository.isOwner.mockResolvedValue(false);
      portfolioRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(query)).rejects.toThrow(
        PortfolioNotFoundError,
      );
    });

    it('should throw PortfolioAccessDeniedError when user is not owner', async () => {
      const query = new GetPortfolioByIdQuery('portfolio-123', 'other-user');

      portfolioRepository.isOwner.mockResolvedValue(false);
      portfolioRepository.findById.mockResolvedValue({ id: 'portfolio-123' });

      await expect(handler.execute(query)).rejects.toThrow(
        PortfolioAccessDeniedError,
      );
    });

    it('should throw PortfolioNotFoundError when findByIdWithRequestStatus returns null', async () => {
      const query = new GetPortfolioByIdQuery('portfolio-123', 'user-123');

      portfolioRepository.isOwner.mockResolvedValue(true);
      portfolioRepository.findByIdWithRequestStatus.mockResolvedValue(null);

      await expect(handler.execute(query)).rejects.toThrow(
        PortfolioNotFoundError,
      );
    });

    it('should not call findById when user is owner', async () => {
      const query = new GetPortfolioByIdQuery('portfolio-123', 'user-123');

      portfolioRepository.isOwner.mockResolvedValue(true);
      portfolioRepository.findByIdWithRequestStatus.mockResolvedValue(
        mockPortfolioWithRequestStatus,
      );

      await handler.execute(query);

      expect(portfolioRepository.findById).not.toHaveBeenCalled();
    });

    it('should include portfolio details when available', async () => {
      const query = new GetPortfolioByIdQuery('portfolio-123', 'user-123');

      const portfolioWithDetails = {
        portfolio: mockPortfolio,
        requestId: undefined,
        requestStatus: undefined,
        submission: undefined,
        details: [
          {
            id: 'detail-1',
            lineId: 1,
            name: 'Equity Fund',
            instrumentId: 'INS-001',
            assetClass: 'Equity',
            market: 'US',
            weightage: 60,
          },
          {
            id: 'detail-2',
            lineId: 2,
            name: 'Bond Fund',
            instrumentId: 'INS-002',
            assetClass: 'Fixed Income',
            market: 'US',
            weightage: 40,
          },
        ],
      };

      portfolioRepository.isOwner.mockResolvedValue(true);
      portfolioRepository.findByIdWithRequestStatus.mockResolvedValue(
        portfolioWithDetails,
      );

      const result = await handler.execute(query);

      expect(result.details).toHaveLength(2);
      expect(result.details?.[0].name).toBe('Equity Fund');
      expect(result.details?.[1].name).toBe('Bond Fund');
    });
  });
});
