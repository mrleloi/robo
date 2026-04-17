import { GetMyPortfoliosHandler } from '@core/application/portfolio/queries/get-my-portfolios/get-my-portfolios.handler';
import { GetMyPortfoliosQuery } from '@core/application/portfolio/queries/get-my-portfolios/get-my-portfolios.query';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';

describe('GetMyPortfoliosHandler', () => {
  let handler: GetMyPortfoliosHandler;
  let portfolioRepository: any;

  const mockPortfolios = [
    {
      id: 'portfolio-1',
      companyId: 'company-1',
      riskLevel: RiskLevel.LOW,
      name: 'Conservative Portfolio',
      createdAt: new Date('2025-01-01'),
    },
    {
      id: 'portfolio-2',
      companyId: 'company-1',
      riskLevel: RiskLevel.MEDIUM,
      name: 'Balanced Portfolio',
      createdAt: new Date('2025-01-05'),
    },
  ];

  beforeEach(() => {
    portfolioRepository = {
      findByUserId: jest.fn(),
    };

    handler = new GetMyPortfoliosHandler(portfolioRepository);
  });

  describe('execute', () => {
    it('should return paginated list of user portfolios', async () => {
      const query = new GetMyPortfoliosQuery(
        'user-123',
        1,
        10,
        'createdAt',
        'DESC',
      );

      portfolioRepository.findByUserId.mockResolvedValue({
        data: mockPortfolios,
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      const result = await handler.execute(query);

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
      expect(result.totalPages).toBe(1);
    });

    it('should pass correct pagination params to repository', async () => {
      const query = new GetMyPortfoliosQuery('user-123', 2, 20, 'name', 'ASC');

      portfolioRepository.findByUserId.mockResolvedValue({
        data: [],
        total: 0,
        page: 2,
        limit: 20,
        totalPages: 0,
      });

      await handler.execute(query);

      expect(portfolioRepository.findByUserId).toHaveBeenCalledWith(
        'user-123',
        {
          page: 2,
          limit: 20,
          sortBy: 'name',
          sortOrder: 'ASC',
        },
      );
    });

    it('should return empty list when user has no portfolios', async () => {
      const query = new GetMyPortfoliosQuery('user-no-portfolios', 1, 10);

      portfolioRepository.findByUserId.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      const result = await handler.execute(query);

      expect(result.data).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('should handle multiple pages of portfolios', async () => {
      const query = new GetMyPortfoliosQuery('user-123', 1, 1);

      portfolioRepository.findByUserId.mockResolvedValue({
        data: [mockPortfolios[0]],
        total: 2,
        page: 1,
        limit: 1,
        totalPages: 2,
      });

      const result = await handler.execute(query);

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(2);
      expect(result.totalPages).toBe(2);
    });
  });
});
