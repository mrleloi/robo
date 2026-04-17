import { GetTemplateHandler } from '@core/application/portfolio-template/queries/get-template/get-template.handler';
import { GetTemplateQuery } from '@core/application/portfolio-template/queries/get-template/get-template.query';
import { PortfolioTemplatePort } from '@core/application/portfolio-template/ports';
import { RiskLevel } from '@persistence/entities/enums';
import Decimal from 'decimal.js';
import { createMockPortfolioTemplateRepository } from '@test/helpers';

describe('GetTemplateHandler', () => {
  let handler: GetTemplateHandler;
  let templateRepository: jest.Mocked<PortfolioTemplatePort>;

  const mockTemplateWithDetails = {
    id: 'TMPL-001',
    name: 'Conservative Portfolio',
    description: 'Low risk investment portfolio',
    companyId: 'COMP-001',
    riskLevel: RiskLevel.LOW,
    createdAt: new Date(),
    updatedAt: new Date(),
    details: [
      {
        id: 'DET-001',
        lineId: 1,
        name: 'Bond Fund',
        instrumentId: 'INS-001',
        assetClass: 'FIXED_INCOME',
        market: 'US',
        weightage: new Decimal(0.6),
        instrument: {
          id: 'INS-001',
          shortName: 'BOND',
          name: 'Bond Fund',
          ticker: 'BOND',
          isin: 'US1234567890',
        },
      },
      {
        id: 'DET-002',
        lineId: 2,
        name: 'Equity Fund',
        instrumentId: 'INS-002',
        assetClass: 'EQUITY',
        market: 'US',
        weightage: new Decimal(0.4),
        instrument: {
          id: 'INS-002',
          shortName: 'EQT',
          name: 'Equity Fund',
          ticker: 'EQT',
          isin: 'US0987654321',
        },
      },
    ],
  };

  beforeEach(() => {
    templateRepository = createMockPortfolioTemplateRepository();

    handler = new GetTemplateHandler(templateRepository);
  });

  describe('execute', () => {
    it('should return template with details by ID', async () => {
      // Arrange
      const query = new GetTemplateQuery('TMPL-001');
      templateRepository.findTemplateById.mockResolvedValue(
        mockTemplateWithDetails,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result!.id).toBe('TMPL-001');
      expect(result!.name).toBe('Conservative Portfolio');
      expect(result!.details).toHaveLength(2);
      expect(templateRepository.findTemplateById).toHaveBeenCalledWith(
        'TMPL-001',
      );
    });

    it('should return null when template not found', async () => {
      // Arrange
      const query = new GetTemplateQuery('TMPL-NONEXISTENT');
      templateRepository.findTemplateById.mockResolvedValue(null);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeNull();
    });

    it('should pass query ID to repository', async () => {
      // Arrange
      const query = new GetTemplateQuery('TMPL-12345');
      templateRepository.findTemplateById.mockResolvedValue(null);

      // Act
      await handler.execute(query);

      // Assert
      expect(templateRepository.findTemplateById).toHaveBeenCalledWith(
        'TMPL-12345',
      );
      expect(templateRepository.findTemplateById).toHaveBeenCalledTimes(1);
    });

    it('should return template with all properties', async () => {
      // Arrange
      const query = new GetTemplateQuery('TMPL-001');
      templateRepository.findTemplateById.mockResolvedValue(
        mockTemplateWithDetails,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toMatchObject({
        id: 'TMPL-001',
        name: 'Conservative Portfolio',
        description: 'Low risk investment portfolio',
        companyId: 'COMP-001',
        riskLevel: RiskLevel.LOW,
      });
      expect(result!.details[0].instrument).toBeDefined();
    });

    it('should return template details with instruments', async () => {
      // Arrange
      const query = new GetTemplateQuery('TMPL-001');
      templateRepository.findTemplateById.mockResolvedValue(
        mockTemplateWithDetails,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result!.details[0]).toMatchObject({
        id: 'DET-001',
        lineId: 1,
        name: 'Bond Fund',
        instrumentId: 'INS-001',
      });
      expect(result!.details[0].instrument!.shortName).toBe('BOND');
    });
  });
});
