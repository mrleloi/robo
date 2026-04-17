import { CopyTemplateHandler } from '@core/application/portfolio-template/commands/copy-template/copy-template.handler';
import { CopyTemplateCommand } from '@core/application/portfolio-template/commands/copy-template/copy-template.command';
import { TemplateNotFoundError } from '@core/domain/portfolio-template/errors';
import { RiskLevel } from '@persistence/entities/enums';

describe('CopyTemplateHandler', () => {
  let handler: CopyTemplateHandler;
  let templateRepository: any;

  const mockCopiedTemplate = {
    id: 'TPL-00000002',
    name: 'Copied Template',
    description: 'A copied template',
    companyId: 'COM-00000001',
    riskLevel: RiskLevel.MEDIUM,
    createdAt: new Date(),
    updatedAt: null,
    details: [
      {
        id: 'DTL-00000003',
        lineId: 1,
        name: 'Equity',
        instrumentId: 'INS-001',
        assetClass: 'EQUITY',
        market: 'SGX',
        weightage: 0.6,
      },
    ],
  };

  beforeEach(() => {
    templateRepository = {
      templateExists: jest.fn(),
      copyTemplate: jest.fn(),
    };

    handler = new CopyTemplateHandler(templateRepository);
  });

  describe('execute', () => {
    it('should copy template successfully when source exists', async () => {
      const command = new CopyTemplateCommand(
        'TPL-00000001',
        'Copied Template',
        'A copied template',
      );

      templateRepository.templateExists.mockResolvedValue(true);
      templateRepository.copyTemplate.mockResolvedValue(mockCopiedTemplate);

      const result = await handler.execute(command);

      expect(result.id).toBe('TPL-00000002');
      expect(result.name).toBe('Copied Template');
      expect(templateRepository.templateExists).toHaveBeenCalledWith(
        'TPL-00000001',
      );
      expect(templateRepository.copyTemplate).toHaveBeenCalledWith(
        'TPL-00000001',
        'Copied Template',
        'A copied template',
      );
    });

    it('should throw error when source template does not exist', async () => {
      const command = new CopyTemplateCommand(
        'TPL-99999999',
        'Copy of Non-existent',
      );

      templateRepository.templateExists.mockResolvedValue(false);

      await expect(handler.execute(command)).rejects.toThrow(
        TemplateNotFoundError,
      );
      expect(templateRepository.copyTemplate).not.toHaveBeenCalled();
    });

    it('should copy template without description', async () => {
      const command = new CopyTemplateCommand(
        'TPL-00000001',
        'Copied Template',
        undefined,
      );

      templateRepository.templateExists.mockResolvedValue(true);
      templateRepository.copyTemplate.mockResolvedValue(mockCopiedTemplate);

      await handler.execute(command);

      expect(templateRepository.copyTemplate).toHaveBeenCalledWith(
        'TPL-00000001',
        'Copied Template',
        undefined,
      );
    });
  });
});
