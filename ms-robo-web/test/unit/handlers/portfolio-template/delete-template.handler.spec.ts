import { DeleteTemplateHandler } from '@core/application/portfolio-template/commands/delete-template/delete-template.handler';
import { DeleteTemplateCommand } from '@core/application/portfolio-template/commands/delete-template/delete-template.command';
import { TemplateNotFoundError } from '@core/domain/portfolio-template/errors';

describe('DeleteTemplateHandler', () => {
  let handler: DeleteTemplateHandler;
  let templateRepository: any;

  beforeEach(() => {
    templateRepository = {
      templateExists: jest.fn(),
      softDeleteTemplate: jest.fn(),
    };

    handler = new DeleteTemplateHandler(templateRepository);
  });

  describe('execute', () => {
    it('should delete template successfully when it exists', async () => {
      const command = new DeleteTemplateCommand('TPL-00000001');

      templateRepository.templateExists.mockResolvedValue(true);
      templateRepository.softDeleteTemplate.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(templateRepository.templateExists).toHaveBeenCalledWith(
        'TPL-00000001',
      );
      expect(templateRepository.softDeleteTemplate).toHaveBeenCalledWith(
        'TPL-00000001',
      );
    });

    it('should throw error when template does not exist', async () => {
      const command = new DeleteTemplateCommand('TPL-99999999');

      templateRepository.templateExists.mockResolvedValue(false);

      await expect(handler.execute(command)).rejects.toThrow(
        TemplateNotFoundError,
      );
      expect(templateRepository.softDeleteTemplate).not.toHaveBeenCalled();
    });

    it('should perform soft delete not hard delete', async () => {
      const command = new DeleteTemplateCommand('TPL-00000001');

      templateRepository.templateExists.mockResolvedValue(true);
      templateRepository.softDeleteTemplate.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(templateRepository.softDeleteTemplate).toHaveBeenCalledTimes(1);
    });
  });
});
