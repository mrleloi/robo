import { CreateTemplateHandler } from '@core/application/portfolio-template/commands/create-template/create-template.handler';
import { CreateTemplateCommand } from '@core/application/portfolio-template/commands/create-template/create-template.command';
import { RiskLevel } from '@persistence/entities/enums';
import {
  InvalidWeightageError,
  DuplicateLineIdError,
} from '@core/domain/portfolio-template/errors';
import { PortfolioTemplatePort } from '@core/application/portfolio-template/ports';
import { createMockPortfolioTemplateRepository } from '@test/helpers';

describe('CreateTemplateHandler', () => {
  let handler: CreateTemplateHandler;
  let repository: jest.Mocked<PortfolioTemplatePort>;

  const validDetails = [
    { lineId: 1, instrumentId: 'INS-00000001', weightage: 50 },
    { lineId: 2, instrumentId: 'INS-00000002', weightage: 50 },
  ];

  const mockTemplate = {
    id: 'TPL-00000001',
    name: 'Test Template',
    description: 'Test Description',
    companyId: 'CMP-00000001',
    riskLevel: RiskLevel.MEDIUM,
    details: validDetails,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockPortfolioTemplateRepository();

    handler = new CreateTemplateHandler(repository);
  });

  describe('execute', () => {
    it('should create template successfully', async () => {
      // Arrange
      const command = new CreateTemplateCommand(
        'Test Template',
        'CMP-00000001',
        RiskLevel.MEDIUM,
        validDetails,
        'Test Description',
      );

      repository.createTemplate.mockResolvedValue(mockTemplate as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.name).toBe('Test Template');
    });

    it('should throw InvalidWeightageError when total weightage is not 100', async () => {
      // Arrange
      const invalidDetails = [
        { lineId: 1, instrumentId: 'INS-00000001', weightage: 30 },
        { lineId: 2, instrumentId: 'INS-00000002', weightage: 30 },
        // Total = 60, not 100
      ];

      const command = new CreateTemplateCommand(
        'Test Template',
        'CMP-00000001',
        RiskLevel.MEDIUM,
        invalidDetails,
      );

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidWeightageError,
      );
      expect(repository.createTemplate).not.toHaveBeenCalled();
    });

    it('should throw InvalidWeightageError when total weightage exceeds 100', async () => {
      // Arrange
      const invalidDetails = [
        { lineId: 1, instrumentId: 'INS-00000001', weightage: 60 },
        { lineId: 2, instrumentId: 'INS-00000002', weightage: 60 },
        // Total = 120
      ];

      const command = new CreateTemplateCommand(
        'Test Template',
        'CMP-00000001',
        RiskLevel.MEDIUM,
        invalidDetails,
      );

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidWeightageError,
      );
    });

    it('should throw DuplicateLineIdError when line IDs are not unique', async () => {
      // Arrange
      const duplicateDetails = [
        { lineId: 1, instrumentId: 'INS-00000001', weightage: 50 },
        { lineId: 1, instrumentId: 'INS-00000002', weightage: 50 }, // Duplicate lineId
      ];

      const command = new CreateTemplateCommand(
        'Test Template',
        'CMP-00000001',
        RiskLevel.MEDIUM,
        duplicateDetails,
      );

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        DuplicateLineIdError,
      );
      expect(repository.createTemplate).not.toHaveBeenCalled();
    });

    it('should allow small weightage tolerance (within 0.01)', async () => {
      // Arrange
      const nearlyValidDetails = [
        { lineId: 1, instrumentId: 'INS-00000001', weightage: 33.333 },
        { lineId: 2, instrumentId: 'INS-00000002', weightage: 33.333 },
        { lineId: 3, instrumentId: 'INS-00000003', weightage: 33.334 },
        // Total = 100.000
      ];

      const command = new CreateTemplateCommand(
        'Test Template',
        'CMP-00000001',
        RiskLevel.MEDIUM,
        nearlyValidDetails,
      );

      repository.createTemplate.mockResolvedValue(mockTemplate as any);

      // Act & Assert - should not throw
      await expect(handler.execute(command)).resolves.toBeDefined();
    });

    it('should pass all fields to repository', async () => {
      // Arrange
      const command = new CreateTemplateCommand(
        'My Template',
        'CMP-00000001',
        RiskLevel.HIGH,
        validDetails,
        'Detailed description',
      );

      repository.createTemplate.mockResolvedValue(mockTemplate as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.createTemplate).toHaveBeenCalledWith({
        name: 'My Template',
        description: 'Detailed description',
        companyId: 'CMP-00000001',
        riskLevel: RiskLevel.HIGH,
        details: validDetails,
      });
    });

    it('should validate weightage before creating', async () => {
      // Arrange
      const command = new CreateTemplateCommand(
        'Test Template',
        'CMP-00000001',
        RiskLevel.MEDIUM,
        validDetails,
      );

      repository.createTemplate.mockResolvedValue(mockTemplate as any);

      // Act
      await handler.execute(command);

      // Assert - validation passed, createTemplate was called
      expect(repository.createTemplate).toHaveBeenCalledTimes(1);
    });
  });
});
