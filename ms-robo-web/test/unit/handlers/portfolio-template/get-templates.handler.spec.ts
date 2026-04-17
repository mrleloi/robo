import { GetTemplatesHandler } from '@core/application/portfolio-template/queries/get-templates/get-templates.handler';
import { GetTemplatesQuery } from '@core/application/portfolio-template/queries/get-templates/get-templates.query';
import { RiskLevel } from '@persistence/entities/enums';

describe('GetTemplatesHandler', () => {
  let handler: GetTemplatesHandler;
  let templateRepository: any;

  const mockPaginatedResult = {
    data: [
      {
        id: 'TPL-00000001',
        name: 'Template 1',
        description: 'First template',
        companyId: 'COM-00000001',
        riskLevel: RiskLevel.MEDIUM,
        createdAt: new Date('2025-01-01'),
        updatedAt: null,
      },
      {
        id: 'TPL-00000002',
        name: 'Template 2',
        description: 'Second template',
        companyId: 'COM-00000001',
        riskLevel: RiskLevel.HIGH,
        createdAt: new Date('2025-01-02'),
        updatedAt: null,
      },
    ],
    total: 2,
    page: 1,
    limit: 20,
    totalPages: 1,
  };

  beforeEach(() => {
    templateRepository = {
      findTemplates: jest.fn(),
    };

    handler = new GetTemplatesHandler(templateRepository);
  });

  describe('execute', () => {
    it('should return paginated templates', async () => {
      const query = new GetTemplatesQuery(1, 20);

      templateRepository.findTemplates.mockResolvedValue(mockPaginatedResult);

      const result = await handler.execute(query);

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
      expect(result.totalPages).toBe(1);
    });

    it('should filter by company ID', async () => {
      const query = new GetTemplatesQuery(1, 20, { companyId: 'COM-00000001' });

      templateRepository.findTemplates.mockResolvedValue(mockPaginatedResult);

      await handler.execute(query);

      expect(templateRepository.findTemplates).toHaveBeenCalledWith(
        expect.objectContaining({ companyId: 'COM-00000001' }),
      );
    });

    it('should filter by risk level', async () => {
      const query = new GetTemplatesQuery(1, 20, {
        riskLevel: RiskLevel.HIGH,
      });

      templateRepository.findTemplates.mockResolvedValue({
        ...mockPaginatedResult,
        data: [mockPaginatedResult.data[1]],
        total: 1,
      });

      await handler.execute(query);

      expect(templateRepository.findTemplates).toHaveBeenCalledWith(
        expect.objectContaining({ riskLevel: RiskLevel.HIGH }),
      );
    });

    it('should filter by search term', async () => {
      const query = new GetTemplatesQuery(1, 20, { search: 'Template 1' });

      templateRepository.findTemplates.mockResolvedValue({
        ...mockPaginatedResult,
        data: [mockPaginatedResult.data[0]],
        total: 1,
      });

      await handler.execute(query);

      expect(templateRepository.findTemplates).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'Template 1' }),
      );
    });

    it('should apply sort options', async () => {
      const query = new GetTemplatesQuery(1, 20, undefined, {
        orderBy: 'createdAt',
        order: 'DESC',
      });

      templateRepository.findTemplates.mockResolvedValue(mockPaginatedResult);

      await handler.execute(query);

      expect(templateRepository.findTemplates).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: 'createdAt',
          order: 'DESC',
        }),
      );
    });

    it('should return empty result when no templates found', async () => {
      const query = new GetTemplatesQuery(1, 20);

      templateRepository.findTemplates.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      });

      const result = await handler.execute(query);

      expect(result.data).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('should handle multiple pages', async () => {
      const query = new GetTemplatesQuery(2, 10);

      templateRepository.findTemplates.mockResolvedValue({
        ...mockPaginatedResult,
        page: 2,
        limit: 10,
        totalPages: 3,
        total: 25,
      });

      const result = await handler.execute(query);

      expect(result.page).toBe(2);
      expect(result.limit).toBe(10);
      expect(result.totalPages).toBe(3);
    });
  });
});
