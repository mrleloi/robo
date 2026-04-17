import { GetPortfolioByIdHandler } from '@core/application/portfolio/queries/get-portfolio-by-id/get-portfolio-by-id.handler';
import { GetPortfolioByIdQuery } from '@core/application/portfolio/queries/get-portfolio-by-id/get-portfolio-by-id.query';
import { PortfolioPort } from '@core/application/portfolio-request/ports';
import { createMockPortfolioRepository } from '@test/helpers';
import {
  PortfolioNotFoundError,
  PortfolioAccessDeniedError,
} from '@core/domain/portfolio/errors';
import { RiskLevel } from '@persistence/entities/enums';

describe('GetPortfolioByIdHandler', () => {
  let handler: GetPortfolioByIdHandler;
  let portfolioRepository: jest.Mocked<PortfolioPort>;

  const mockPortfolio = {
    id: 'PTFO-001',
    name: 'My Portfolio',
    description: 'Personal investment portfolio',
    companyId: 'COMP-001',
    riskLevel: RiskLevel.MEDIUM,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPortfolioWithRequestStatus = {
    portfolio: mockPortfolio,
    userName: 'John Doe',
  };

  beforeEach(() => {
    portfolioRepository = createMockPortfolioRepository();

    handler = new GetPortfolioByIdHandler(portfolioRepository);
  });

  describe('execute', () => {
    it('should return portfolio when user is owner', async () => {
      // Arrange
      const query = new GetPortfolioByIdQuery('PTFO-001', 'USR-001');
      portfolioRepository.isOwner.mockResolvedValue(true);
      portfolioRepository.findByIdWithRequestStatus.mockResolvedValue(
        mockPortfolioWithRequestStatus as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.portfolio.id).toBe('PTFO-001');
      expect(result.userName).toBe('John Doe');
      expect(portfolioRepository.isOwner).toHaveBeenCalledWith(
        'PTFO-001',
        'USR-001',
      );
    });

    it('should throw PortfolioNotFoundError when portfolio does not exist', async () => {
      // Arrange
      const query = new GetPortfolioByIdQuery('PTFO-999', 'USR-001');
      portfolioRepository.isOwner.mockResolvedValue(false);
      portfolioRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        PortfolioNotFoundError,
      );
    });

    it('should throw PortfolioAccessDeniedError when user is not owner', async () => {
      // Arrange
      const query = new GetPortfolioByIdQuery('PTFO-001', 'USR-OTHER');
      portfolioRepository.isOwner.mockResolvedValue(false);
      portfolioRepository.findById.mockResolvedValue(mockPortfolio as any);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        PortfolioAccessDeniedError,
      );
    });

    it('should throw PortfolioNotFoundError when portfolio found by owner but not with request status', async () => {
      // Arrange
      const query = new GetPortfolioByIdQuery('PTFO-001', 'USR-001');
      portfolioRepository.isOwner.mockResolvedValue(true);
      portfolioRepository.findByIdWithRequestStatus.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        PortfolioNotFoundError,
      );
    });

    it('should check ownership before fetching full portfolio', async () => {
      // Arrange
      const query = new GetPortfolioByIdQuery('PTFO-001', 'USR-001');
      portfolioRepository.isOwner.mockResolvedValue(true);
      portfolioRepository.findByIdWithRequestStatus.mockResolvedValue(
        mockPortfolioWithRequestStatus as any,
      );

      // Act
      await handler.execute(query);

      // Assert
      expect(portfolioRepository.isOwner).toHaveBeenCalledTimes(1);
      expect(
        portfolioRepository.findByIdWithRequestStatus,
      ).toHaveBeenCalledTimes(1);
    });

    it('should skip ownership check when userId is undefined (admin access)', async () => {
      // Arrange
      const query = new GetPortfolioByIdQuery('PTFO-001');
      portfolioRepository.findByIdWithRequestStatus.mockResolvedValue(
        mockPortfolioWithRequestStatus as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.portfolio.id).toBe('PTFO-001');
      expect(portfolioRepository.isOwner).not.toHaveBeenCalled();
      expect(portfolioRepository.findById).not.toHaveBeenCalled();
    });

    it('should throw PortfolioNotFoundError for admin access when portfolio not found', async () => {
      // Arrange
      const query = new GetPortfolioByIdQuery('PTFO-999');
      portfolioRepository.findByIdWithRequestStatus.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        PortfolioNotFoundError,
      );
      expect(portfolioRepository.isOwner).not.toHaveBeenCalled();
    });
  });
});
