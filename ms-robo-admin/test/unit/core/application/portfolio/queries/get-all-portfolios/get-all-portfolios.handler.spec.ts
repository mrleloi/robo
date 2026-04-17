import { GetAllPortfoliosHandler } from '@core/application/portfolio/queries/get-all-portfolios/get-all-portfolios.handler';
import { GetAllPortfoliosQuery } from '@core/application/portfolio/queries/get-all-portfolios/get-all-portfolios.query';
import { PortfolioPort } from '@core/application/portfolio-request/ports';
import { RiskLevel } from '@persistence/entities/enums';
import { createMockPortfolioRepository } from '@test/helpers';

describe('GetAllPortfoliosHandler', () => {
  let handler: GetAllPortfoliosHandler;
  let portfolioRepository: jest.Mocked<PortfolioPort>;

  const mockPaginatedResult = {
    data: [
      {
        portfolio: {
          id: 'PTFO-001',
          name: 'Growth Portfolio',
          companyId: 'COMP-001',
          riskLevel: RiskLevel.HIGH,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        requestId: 'REQ-001',
        requestStatus: 'COMPLETED',
        userName: 'John Doe',
        userId: 'USR-001',
      },
      {
        portfolio: {
          id: 'PTFO-002',
          name: 'Conservative Portfolio',
          companyId: 'COMP-001',
          riskLevel: RiskLevel.LOW,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        requestId: 'REQ-002',
        requestStatus: 'PENDING',
        userName: 'Jane Smith',
        userId: 'USR-002',
      },
    ],
    total: 2,
    page: 1,
    limit: 20,
    totalPages: 1,
  };

  beforeEach(() => {
    portfolioRepository = createMockPortfolioRepository();
    handler = new GetAllPortfoliosHandler(portfolioRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('execute', () => {
    it('should return paginated portfolios with default options', async () => {
      portfolioRepository.findAllPaginated.mockResolvedValue(
        mockPaginatedResult as any,
      );

      const query = new GetAllPortfoliosQuery();
      const result = await handler.execute(query);

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(portfolioRepository.findAllPaginated).toHaveBeenCalledWith({
        page: 1,
        limit: 20,
        sortBy: 'createdAt',
        sortOrder: 'DESC',
        search: undefined,
        riskLevel: undefined,
        companyId: undefined,
      });
    });

    it('should pass custom pagination options', async () => {
      portfolioRepository.findAllPaginated.mockResolvedValue({
        ...mockPaginatedResult,
        page: 2,
        limit: 10,
      } as any);

      const query = new GetAllPortfoliosQuery(2, 10, 'name', 'ASC');
      await handler.execute(query);

      expect(portfolioRepository.findAllPaginated).toHaveBeenCalledWith({
        page: 2,
        limit: 10,
        sortBy: 'name',
        sortOrder: 'ASC',
        search: undefined,
        riskLevel: undefined,
        companyId: undefined,
      });
    });

    it('should pass search filter', async () => {
      portfolioRepository.findAllPaginated.mockResolvedValue(
        mockPaginatedResult as any,
      );

      const query = new GetAllPortfoliosQuery(
        1,
        20,
        'createdAt',
        'DESC',
        'Growth',
      );
      await handler.execute(query);

      expect(portfolioRepository.findAllPaginated).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'Growth' }),
      );
    });

    it('should pass riskLevel filter', async () => {
      portfolioRepository.findAllPaginated.mockResolvedValue(
        mockPaginatedResult as any,
      );

      const query = new GetAllPortfoliosQuery(
        1,
        20,
        'createdAt',
        'DESC',
        undefined,
        'high',
      );
      await handler.execute(query);

      expect(portfolioRepository.findAllPaginated).toHaveBeenCalledWith(
        expect.objectContaining({ riskLevel: 'high' }),
      );
    });

    it('should pass companyId filter', async () => {
      portfolioRepository.findAllPaginated.mockResolvedValue(
        mockPaginatedResult as any,
      );

      const query = new GetAllPortfoliosQuery(
        1,
        20,
        'createdAt',
        'DESC',
        undefined,
        undefined,
        'COMP-001',
      );
      await handler.execute(query);

      expect(portfolioRepository.findAllPaginated).toHaveBeenCalledWith(
        expect.objectContaining({ companyId: 'COMP-001' }),
      );
    });

    it('should return empty data when no portfolios exist', async () => {
      portfolioRepository.findAllPaginated.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      });

      const query = new GetAllPortfoliosQuery();
      const result = await handler.execute(query);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should propagate repository errors', async () => {
      portfolioRepository.findAllPaginated.mockRejectedValue(
        new Error('Database error'),
      );

      const query = new GetAllPortfoliosQuery();

      await expect(handler.execute(query)).rejects.toThrow('Database error');
    });
  });
});
