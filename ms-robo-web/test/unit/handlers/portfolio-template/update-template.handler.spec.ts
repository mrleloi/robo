import { UpdateTemplateHandler } from '@core/application/portfolio-template/commands/update-template/update-template.handler';
import { UpdateTemplateCommand } from '@core/application/portfolio-template/commands/update-template/update-template.command';
import {
  TemplateNotFoundError,
  InvalidWeightageError,
  DuplicateLineIdError,
} from '@core/domain/portfolio-template/errors';
import { RiskLevel } from '@persistence/entities/enums';

describe('UpdateTemplateHandler', () => {
  let handler: UpdateTemplateHandler;
  let templateRepository: any;

  const mockUpdatedTemplate = {
    id: 'TPL-00000001',
    name: 'Updated Template',
    description: 'An updated template',
    companyId: 'COM-00000001',
    riskLevel: RiskLevel.HIGH,
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date(),
    details: [
      {
        id: 'DTL-00000001',
        lineId: 1,
        name: 'Equity',
        instrumentId: 'INS-001',
        assetClass: 'EQUITY',
        market: 'SGX',
        weightage: 0.7,
      },
      {
        id: 'DTL-00000002',
        lineId: 2,
        name: 'Bonds',
        instrumentId: 'INS-002',
        assetClass: 'BOND',
        market: 'SGX',
        weightage: 0.3,
      },
    ],
  };

  beforeEach(() => {
    templateRepository = {
      templateExists: jest.fn(),
      updateTemplate: jest.fn(),
    };

    handler = new UpdateTemplateHandler(templateRepository);
  });

  describe('execute', () => {
    it('should update template name and description', async () => {
      const command = new UpdateTemplateCommand(
        'TPL-00000001',
        'Updated Template',
        'An updated template',
      );

      templateRepository.templateExists.mockResolvedValue(true);
      templateRepository.updateTemplate.mockResolvedValue(mockUpdatedTemplate);

      const result = await handler.execute(command);

      expect(result.name).toBe('Updated Template');
      expect(templateRepository.updateTemplate).toHaveBeenCalledWith(
        'TPL-00000001',
        {
          name: 'Updated Template',
          description: 'An updated template',
          riskLevel: undefined,
          details: undefined,
        },
      );
    });

    it('should throw error when template does not exist', async () => {
      const command = new UpdateTemplateCommand(
        'TPL-99999999',
        'Update Non-existent',
      );

      templateRepository.templateExists.mockResolvedValue(false);

      await expect(handler.execute(command)).rejects.toThrow(
        TemplateNotFoundError,
      );
      expect(templateRepository.updateTemplate).not.toHaveBeenCalled();
    });

    it('should update template with new details', async () => {
      const command = new UpdateTemplateCommand(
        'TPL-00000001',
        undefined,
        undefined,
        RiskLevel.HIGH,
        [
          { lineId: 1, name: 'Equity', weightage: 70 },
          { lineId: 2, name: 'Bonds', weightage: 30 },
        ],
      );

      templateRepository.templateExists.mockResolvedValue(true);
      templateRepository.updateTemplate.mockResolvedValue(mockUpdatedTemplate);

      const result = await handler.execute(command);

      expect(result.details).toHaveLength(2);
    });

    it('should throw error when new details weightage does not sum to 100', async () => {
      const command = new UpdateTemplateCommand(
        'TPL-00000001',
        undefined,
        undefined,
        undefined,
        [
          { lineId: 1, name: 'Equity', weightage: 50 },
          { lineId: 2, name: 'Bonds', weightage: 30 },
        ],
      );

      templateRepository.templateExists.mockResolvedValue(true);

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidWeightageError,
      );
      expect(templateRepository.updateTemplate).not.toHaveBeenCalled();
    });

    it('should throw error when new details have duplicate lineIds', async () => {
      const command = new UpdateTemplateCommand(
        'TPL-00000001',
        undefined,
        undefined,
        undefined,
        [
          { lineId: 1, name: 'Equity', weightage: 50 },
          { lineId: 1, name: 'Bonds', weightage: 50 }, // Duplicate
        ],
      );

      templateRepository.templateExists.mockResolvedValue(true);

      await expect(handler.execute(command)).rejects.toThrow(
        DuplicateLineIdError,
      );
    });

    it('should update only risk level without validating details', async () => {
      const command = new UpdateTemplateCommand(
        'TPL-00000001',
        undefined,
        undefined,
        RiskLevel.LOW,
        undefined, // No details update
      );

      templateRepository.templateExists.mockResolvedValue(true);
      templateRepository.updateTemplate.mockResolvedValue({
        ...mockUpdatedTemplate,
        riskLevel: RiskLevel.LOW,
      });

      await handler.execute(command);

      expect(templateRepository.updateTemplate).toHaveBeenCalledWith(
        'TPL-00000001',
        expect.objectContaining({
          riskLevel: RiskLevel.LOW,
          details: undefined,
        }),
      );
    });
  });
});
