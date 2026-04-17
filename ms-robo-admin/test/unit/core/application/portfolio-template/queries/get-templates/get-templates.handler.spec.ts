import { GetTemplatesHandler } from '@core/application/portfolio-template/queries/get-templates/get-templates.handler';
import { GetTemplatesQuery } from '@core/application/portfolio-template/queries/get-templates/get-templates.query';
import { PortfolioTemplatePort } from '@core/application/portfolio-template/ports';
import { RiskLevel } from '@persistence/entities/enums';
import { createMockPortfolioTemplateRepository } from '@test/helpers';

describe('GetTemplatesHandler', () => {
  let handler: GetTemplatesHandler;
  let templateRepository: jest.Mocked<PortfolioTemplatePort>;

  const mockPaginatedResult = {
    data: [
      {
        id: 'TMPL-001',
        name: 'Conservative Portfolio',
        description: 'Low risk investment portfolio',
        companyId: 'COMP-001',
        riskLevel: RiskLevel.LOW,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'TMPL-002',
        name: 'Aggressive Portfolio',
        description: 'High risk investment portfolio',
        companyId: 'COMP-001',
        riskLevel: RiskLevel.HIGH,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
    total: 2,
    page: 1,
    limit: 10,
    totalPages: 1,
  };

  beforeEach(() => {
    templateRepository = createMockPortfolioTemplateRepository();

    handler = new GetTemplatesHandler(templateRepository);
  });

  describe('execute', () => {
    it('should return paginated templates', async () => {
      // Arrange
      const query = new GetTemplatesQuery(1, 10);
      templateRepository.findTemplates.mockResolvedValue(mockPaginatedResult);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
    });

    it('should apply filter options', async () => {
      // Arrange
      const filterOptions = { companyId: 'COMP-001', riskLevel: RiskLevel.LOW };
      const query = new GetTemplatesQuery(1, 10, filterOptions);
      templateRepository.findTemplates.mockResolvedValue({
        ...mockPaginatedResult,
        data: [mockPaginatedResult.data[0]],
        total: 1,
      });

      // Act
      await handler.execute(query);

      // Assert
      expect(templateRepository.findTemplates).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        companyId: 'COMP-001',
        riskLevel: RiskLevel.LOW,
        search: undefined,
        orderBy: undefined,
        order: undefined,
      });
    });

    it('should apply sort options', async () => {
      // Arrange
      const sortOptions = { orderBy: 'name' as const, order: 'ASC' as const };
      const query = new GetTemplatesQuery(1, 10, null, sortOptions);
      templateRepository.findTemplates.mockResolvedValue(mockPaginatedResult);

      // Act
      await handler.execute(query);

      // Assert
      expect(templateRepository.findTemplates).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        companyId: undefined,
        riskLevel: undefined,
        search: undefined,
        orderBy: 'name',
        order: 'ASC',
      });
    });

    it('should apply search filter', async () => {
      // Arrange
      const filterOptions = { search: 'Conservative' };
      const query = new GetTemplatesQuery(1, 10, filterOptions);
      templateRepository.findTemplates.mockResolvedValue({
        ...mockPaginatedResult,
        data: [mockPaginatedResult.data[0]],
        total: 1,
      });

      // Act
      await handler.execute(query);

      // Assert
      expect(templateRepository.findTemplates).toHaveBeenCalledWith(
        expect.objectContaining({
          search: 'Conservative',
        }),
      );
    });

    it('should return empty data when no templates found', async () => {
      // Arrange
      const query = new GetTemplatesQuery(1, 10);
      templateRepository.findTemplates.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.totalPages).toBe(0);
    });

    it('should calculate correct pagination values', async () => {
      // Arrange
      const query = new GetTemplatesQuery(2, 5);
      templateRepository.findTemplates.mockResolvedValue({
        data: mockPaginatedResult.data,
        total: 15,
        page: 2,
        limit: 5,
        totalPages: 3,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.page).toBe(2);
      expect(result.limit).toBe(5);
      expect(result.totalPages).toBe(3);
    });

    it('should pass all parameters to repository', async () => {
      // Arrange
      const filterOptions = {
        companyId: 'COMP-002',
        riskLevel: RiskLevel.MEDIUM,
        search: 'balanced',
      };
      const sortOptions = {
        orderBy: 'createdAt' as const,
        order: 'DESC' as const,
      };
      const query = new GetTemplatesQuery(3, 20, filterOptions, sortOptions);
      templateRepository.findTemplates.mockResolvedValue(mockPaginatedResult);

      // Act
      await handler.execute(query);

      // Assert
      expect(templateRepository.findTemplates).toHaveBeenCalledWith({
        page: 3,
        limit: 20,
        companyId: 'COMP-002',
        riskLevel: RiskLevel.MEDIUM,
        search: 'balanced',
        orderBy: 'createdAt',
        order: 'DESC',
      });
    });
  });
});
