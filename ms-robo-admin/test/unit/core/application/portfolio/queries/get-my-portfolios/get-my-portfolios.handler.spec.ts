import { GetMyPortfoliosHandler } from '@core/application/portfolio/queries/get-my-portfolios/get-my-portfolios.handler';
import { GetMyPortfoliosQuery } from '@core/application/portfolio/queries/get-my-portfolios/get-my-portfolios.query';
import { PortfolioPort } from '@core/application/portfolio-request/ports';
import { RiskLevel } from '@persistence/entities/enums';
import { createMockPortfolioRepository } from '@test/helpers';

describe('GetMyPortfoliosHandler', () => {
  let handler: GetMyPortfoliosHandler;
  let portfolioRepository: jest.Mocked<PortfolioPort>;

  const mockPaginatedResult = {
    data: [
      {
        portfolio: {
          id: 'PTFO-001',
          name: 'My Portfolio 1',
          companyId: 'COMP-001',
          riskLevel: RiskLevel.LOW,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        requestId: 'REQ-001',
        requestStatus: 'COMPLETED',
      },
      {
        portfolio: {
          id: 'PTFO-002',
          name: 'My Portfolio 2',
          companyId: 'COMP-001',
          riskLevel: RiskLevel.HIGH,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        requestId: 'REQ-002',
        requestStatus: 'PENDING',
      },
    ],
    total: 2,
    page: 1,
    limit: 20,
    totalPages: 1,
  };

  beforeEach(() => {
    portfolioRepository = createMockPortfolioRepository();

    handler = new GetMyPortfoliosHandler(portfolioRepository);
  });

  describe('execute', () => {
    it('should return paginated portfolios for user', async () => {
      // Arrange
      const query = new GetMyPortfoliosQuery('USR-001');
      portfolioRepository.findByUserId.mockResolvedValue(
        mockPaginatedResult as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
    });

    it('should pass default pagination options', async () => {
      // Arrange
      const query = new GetMyPortfoliosQuery('USR-001');
      portfolioRepository.findByUserId.mockResolvedValue(
        mockPaginatedResult as any,
      );

      // Act
      await handler.execute(query);

      // Assert
      expect(portfolioRepository.findByUserId).toHaveBeenCalledWith('USR-001', {
        page: 1,
        limit: 20,
        sortBy: 'createdAt',
        sortOrder: 'DESC',
      });
    });

    it('should pass custom pagination options', async () => {
      // Arrange
      const query = new GetMyPortfoliosQuery('USR-001', 2, 10, 'name', 'ASC');
      portfolioRepository.findByUserId.mockResolvedValue({
        ...mockPaginatedResult,
        page: 2,
        limit: 10,
      } as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(portfolioRepository.findByUserId).toHaveBeenCalledWith('USR-001', {
        page: 2,
        limit: 10,
        sortBy: 'name',
        sortOrder: 'ASC',
      });
    });

    it('should return empty data when user has no portfolios', async () => {
      // Arrange
      const query = new GetMyPortfoliosQuery('USR-NEW');
      portfolioRepository.findByUserId.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should calculate correct total pages', async () => {
      // Arrange
      const query = new GetMyPortfoliosQuery('USR-001', 1, 5);
      portfolioRepository.findByUserId.mockResolvedValue({
        data: mockPaginatedResult.data,
        total: 15,
        page: 1,
        limit: 5,
        totalPages: 3,
      } as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.totalPages).toBe(3);
    });

    it('should include request status in portfolio data', async () => {
      // Arrange
      const query = new GetMyPortfoliosQuery('USR-001');
      portfolioRepository.findByUserId.mockResolvedValue(
        mockPaginatedResult as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data[0].requestStatus).toBe('COMPLETED');
      expect(result.data[1].requestStatus).toBe('PENDING');
    });
  });
});
