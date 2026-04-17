import { DeleteTemplateHandler } from '@core/application/portfolio-template/commands/delete-template/delete-template.handler';
import { DeleteTemplateCommand } from '@core/application/portfolio-template/commands/delete-template/delete-template.command';
import { TemplateNotFoundError } from '@core/domain/portfolio-template/errors';
import { PortfolioTemplatePort } from '@core/application/portfolio-template/ports';
import { createMockPortfolioTemplateRepository } from '@test/helpers';

describe('DeleteTemplateHandler', () => {
  let handler: DeleteTemplateHandler;
  let repository: jest.Mocked<PortfolioTemplatePort>;

  beforeEach(() => {
    repository = createMockPortfolioTemplateRepository();

    handler = new DeleteTemplateHandler(repository);
  });

  describe('execute', () => {
    it('should delete template successfully', async () => {
      // Arrange
      const command = new DeleteTemplateCommand('TPL-00000001');

      repository.templateExists.mockResolvedValue(true);
      repository.softDeleteTemplate.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.softDeleteTemplate).toHaveBeenCalledWith(
        'TPL-00000001',
      );
    });

    it('should throw TemplateNotFoundError when template does not exist', async () => {
      // Arrange
      const command = new DeleteTemplateCommand('TPL-99999999');

      repository.templateExists.mockResolvedValue(false);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        TemplateNotFoundError,
      );
      expect(repository.softDeleteTemplate).not.toHaveBeenCalled();
    });

    it('should check template existence before deletion', async () => {
      // Arrange
      const command = new DeleteTemplateCommand('TPL-00000001');

      repository.templateExists.mockResolvedValue(true);
      repository.softDeleteTemplate.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.templateExists).toHaveBeenCalledWith('TPL-00000001');
    });

    it('should perform soft delete not hard delete', async () => {
      // Arrange
      const command = new DeleteTemplateCommand('TPL-00000001');

      repository.templateExists.mockResolvedValue(true);
      repository.softDeleteTemplate.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.softDeleteTemplate).toHaveBeenCalledWith(
        'TPL-00000001',
      );
      expect(repository.softDeleteTemplate).toHaveBeenCalledTimes(1);
    });
  });
});
