import { UpdateTemplateHandler } from '@core/application/portfolio-template/commands/update-template/update-template.handler';
import { UpdateTemplateCommand } from '@core/application/portfolio-template/commands/update-template/update-template.command';
import { RiskLevel } from '@persistence/entities/enums';
import {
  TemplateNotFoundError,
  InvalidWeightageError,
  DuplicateLineIdError,
} from '@core/domain/portfolio-template/errors';
import { PortfolioTemplatePort } from '@core/application/portfolio-template/ports';
import { createMockPortfolioTemplateRepository } from '@test/helpers';

describe('UpdateTemplateHandler', () => {
  let handler: UpdateTemplateHandler;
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

    handler = new UpdateTemplateHandler(repository);
  });

  describe('execute', () => {
    it('should update template successfully', async () => {
      // Arrange
      const command = new UpdateTemplateCommand(
        'TPL-00000001',
        'Updated Template',
        'Updated description',
        RiskLevel.HIGH,
      );

      const updatedTemplate = {
        ...mockTemplate,
        name: 'Updated Template',
        description: 'Updated description',
        riskLevel: RiskLevel.HIGH,
      };

      repository.templateExists.mockResolvedValue(true);
      repository.updateTemplate.mockResolvedValue(updatedTemplate as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.name).toBe('Updated Template');
      expect(result.description).toBe('Updated description');
      expect(result.riskLevel).toBe(RiskLevel.HIGH);
    });

    it('should throw TemplateNotFoundError when template does not exist', async () => {
      // Arrange
      const command = new UpdateTemplateCommand('TPL-99999999', 'New Name');

      repository.templateExists.mockResolvedValue(false);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        TemplateNotFoundError,
      );
      expect(repository.updateTemplate).not.toHaveBeenCalled();
    });

    it('should throw InvalidWeightageError when details weightage is not 100', async () => {
      // Arrange
      const invalidDetails = [
        { lineId: 1, instrumentId: 'INS-00000001', weightage: 30 },
        { lineId: 2, instrumentId: 'INS-00000002', weightage: 30 },
      ];

      const command = new UpdateTemplateCommand(
        'TPL-00000001',
        undefined,
        undefined,
        undefined,
        invalidDetails,
      );

      repository.templateExists.mockResolvedValue(true);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidWeightageError,
      );
      expect(repository.updateTemplate).not.toHaveBeenCalled();
    });

    it('should throw DuplicateLineIdError when details have duplicate line IDs', async () => {
      // Arrange
      const duplicateDetails = [
        { lineId: 1, instrumentId: 'INS-00000001', weightage: 50 },
        { lineId: 1, instrumentId: 'INS-00000002', weightage: 50 },
      ];

      const command = new UpdateTemplateCommand(
        'TPL-00000001',
        undefined,
        undefined,
        undefined,
        duplicateDetails,
      );

      repository.templateExists.mockResolvedValue(true);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        DuplicateLineIdError,
      );
      expect(repository.updateTemplate).not.toHaveBeenCalled();
    });

    it('should update only provided fields', async () => {
      // Arrange
      const command = new UpdateTemplateCommand(
        'TPL-00000001',
        'New Name Only',
      );

      repository.templateExists.mockResolvedValue(true);
      repository.updateTemplate.mockResolvedValue({
        ...mockTemplate,
        name: 'New Name Only',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.updateTemplate).toHaveBeenCalledWith('TPL-00000001', {
        name: 'New Name Only',
        description: undefined,
        riskLevel: undefined,
        details: undefined,
      });
    });

    it('should update details when provided with valid weightage', async () => {
      // Arrange
      const command = new UpdateTemplateCommand(
        'TPL-00000001',
        undefined,
        undefined,
        undefined,
        validDetails,
      );

      repository.templateExists.mockResolvedValue(true);
      repository.updateTemplate.mockResolvedValue(mockTemplate as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.updateTemplate).toHaveBeenCalledWith(
        'TPL-00000001',
        expect.objectContaining({
          details: validDetails,
        }),
      );
    });

    it('should not validate weightage when details are not provided', async () => {
      // Arrange
      const command = new UpdateTemplateCommand(
        'TPL-00000001',
        'New Name',
        'New Description',
        RiskLevel.LOW,
        // No details provided
      );

      repository.templateExists.mockResolvedValue(true);
      repository.updateTemplate.mockResolvedValue(mockTemplate as any);

      // Act & Assert - should not throw InvalidWeightageError
      await expect(handler.execute(command)).resolves.toBeDefined();
    });

    it('should check template existence before update', async () => {
      // Arrange
      const command = new UpdateTemplateCommand('TPL-00000001', 'New Name');

      repository.templateExists.mockResolvedValue(true);
      repository.updateTemplate.mockResolvedValue(mockTemplate as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.templateExists).toHaveBeenCalledWith('TPL-00000001');
    });
  });
});
