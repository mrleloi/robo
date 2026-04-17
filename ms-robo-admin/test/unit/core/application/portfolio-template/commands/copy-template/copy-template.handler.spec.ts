import { CopyTemplateHandler } from '@core/application/portfolio-template/commands/copy-template/copy-template.handler';
import { CopyTemplateCommand } from '@core/application/portfolio-template/commands/copy-template/copy-template.command';
import { RiskLevel } from '@persistence/entities/enums';
import { TemplateNotFoundError } from '@core/domain/portfolio-template/errors';
import { PortfolioTemplatePort } from '@core/application/portfolio-template/ports';
import { createMockPortfolioTemplateRepository } from '@test/helpers';

describe('CopyTemplateHandler', () => {
  let handler: CopyTemplateHandler;
  let repository: jest.Mocked<PortfolioTemplatePort>;

  const mockTemplate = {
    id: 'TPL-00000002',
    name: 'Copied Template',
    description: 'Copy description',
    companyId: 'CMP-00000001',
    riskLevel: RiskLevel.MEDIUM,
    details: [
      { lineId: 1, instrumentId: 'INS-00000001', weightage: 50 },
      { lineId: 2, instrumentId: 'INS-00000002', weightage: 50 },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockPortfolioTemplateRepository();

    handler = new CopyTemplateHandler(repository);
  });

  describe('execute', () => {
    it('should copy template successfully', async () => {
      // Arrange
      const command = new CopyTemplateCommand(
        'TPL-00000001',
        'Copied Template',
        'Copy description',
      );

      repository.templateExists.mockResolvedValue(true);
      repository.copyTemplate.mockResolvedValue(mockTemplate as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.name).toBe('Copied Template');
    });

    it('should throw TemplateNotFoundError when source template does not exist', async () => {
      // Arrange
      const command = new CopyTemplateCommand('TPL-99999999', 'New Name');

      repository.templateExists.mockResolvedValue(false);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        TemplateNotFoundError,
      );
      expect(repository.copyTemplate).not.toHaveBeenCalled();
    });

    it('should check template existence before copying', async () => {
      // Arrange
      const command = new CopyTemplateCommand(
        'TPL-00000001',
        'Copied Template',
      );

      repository.templateExists.mockResolvedValue(true);
      repository.copyTemplate.mockResolvedValue(mockTemplate as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.templateExists).toHaveBeenCalledWith('TPL-00000001');
    });

    it('should pass correct parameters to copyTemplate', async () => {
      // Arrange
      const command = new CopyTemplateCommand(
        'TPL-00000001',
        'New Template Name',
        'New Description',
      );

      repository.templateExists.mockResolvedValue(true);
      repository.copyTemplate.mockResolvedValue(mockTemplate as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.copyTemplate).toHaveBeenCalledWith(
        'TPL-00000001',
        'New Template Name',
        'New Description',
      );
    });

    it('should copy template without description', async () => {
      // Arrange
      const command = new CopyTemplateCommand(
        'TPL-00000001',
        'Copied Template',
        // No description
      );

      repository.templateExists.mockResolvedValue(true);
      repository.copyTemplate.mockResolvedValue(mockTemplate as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.copyTemplate).toHaveBeenCalledWith(
        'TPL-00000001',
        'Copied Template',
        undefined,
      );
    });
  });
});
