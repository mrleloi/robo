import { CreateTemplateHandler } from '@core/application/portfolio-template/commands/create-template/create-template.handler';
import { CreateTemplateCommand } from '@core/application/portfolio-template/commands/create-template/create-template.command';
import {
  InvalidWeightageError,
  DuplicateLineIdError,
} from '@core/domain/portfolio-template/errors';
import { RiskLevel } from '@persistence/entities/enums';

describe('CreateTemplateHandler', () => {
  let handler: CreateTemplateHandler;
  let templateRepository: any;

  const mockTemplateResult = {
    id: 'TPL-00000001',
    name: 'Test Template',
    description: 'A test template',
    companyId: 'COM-00000001',
    riskLevel: RiskLevel.MEDIUM,
    createdAt: new Date(),
    updatedAt: null,
    details: [
      {
        id: 'DTL-00000001',
        lineId: 1,
        name: 'Equity',
        instrumentId: 'INS-001',
        assetClass: 'EQUITY',
        market: 'SGX',
        weightage: 0.6,
      },
      {
        id: 'DTL-00000002',
        lineId: 2,
        name: 'Bonds',
        instrumentId: 'INS-002',
        assetClass: 'BOND',
        market: 'SGX',
        weightage: 0.4,
      },
    ],
  };

  beforeEach(() => {
    templateRepository = {
      createTemplate: jest.fn(),
    };

    handler = new CreateTemplateHandler(templateRepository);
  });

  describe('execute', () => {
    it('should create template successfully with valid weightage', async () => {
      const command = new CreateTemplateCommand(
        'Test Template',
        'COM-00000001',
        RiskLevel.MEDIUM,
        [
          { lineId: 1, name: 'Equity', weightage: 60 },
          { lineId: 2, name: 'Bonds', weightage: 40 },
        ],
        'A test template',
      );

      templateRepository.createTemplate.mockResolvedValue(mockTemplateResult);

      const result = await handler.execute(command);

      expect(result.id).toBe('TPL-00000001');
      expect(templateRepository.createTemplate).toHaveBeenCalledWith({
        name: 'Test Template',
        description: 'A test template',
        companyId: 'COM-00000001',
        riskLevel: RiskLevel.MEDIUM,
        details: command.details,
      });
    });

    it('should throw error when weightage does not sum to 100', async () => {
      const command = new CreateTemplateCommand(
        'Test Template',
        'COM-00000001',
        RiskLevel.MEDIUM,
        [
          { lineId: 1, name: 'Equity', weightage: 50 },
          { lineId: 2, name: 'Bonds', weightage: 40 },
        ],
      );

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidWeightageError,
      );
      expect(templateRepository.createTemplate).not.toHaveBeenCalled();
    });

    it('should throw error when weightage exceeds 100', async () => {
      const command = new CreateTemplateCommand(
        'Test Template',
        'COM-00000001',
        RiskLevel.MEDIUM,
        [
          { lineId: 1, name: 'Equity', weightage: 60 },
          { lineId: 2, name: 'Bonds', weightage: 50 },
        ],
      );

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidWeightageError,
      );
    });

    it('should throw error when duplicate lineIds exist', async () => {
      const command = new CreateTemplateCommand(
        'Test Template',
        'COM-00000001',
        RiskLevel.MEDIUM,
        [
          { lineId: 1, name: 'Equity', weightage: 50 },
          { lineId: 1, name: 'Bonds', weightage: 50 }, // Duplicate lineId
        ],
      );

      await expect(handler.execute(command)).rejects.toThrow(
        DuplicateLineIdError,
      );
      expect(templateRepository.createTemplate).not.toHaveBeenCalled();
    });

    it('should allow weightage with small rounding tolerance', async () => {
      const command = new CreateTemplateCommand(
        'Test Template',
        'COM-00000001',
        RiskLevel.MEDIUM,
        [
          { lineId: 1, name: 'Asset 1', weightage: 33.33 },
          { lineId: 2, name: 'Asset 2', weightage: 33.33 },
          { lineId: 3, name: 'Asset 3', weightage: 33.34 },
        ],
      );

      templateRepository.createTemplate.mockResolvedValue(mockTemplateResult);

      await handler.execute(command);

      expect(templateRepository.createTemplate).toHaveBeenCalled();
    });

    it('should handle single detail with 100% weightage', async () => {
      const command = new CreateTemplateCommand(
        'Single Asset Template',
        'COM-00000001',
        RiskLevel.HIGH,
        [{ lineId: 1, name: 'Equity', weightage: 100 }],
      );

      templateRepository.createTemplate.mockResolvedValue({
        ...mockTemplateResult,
        details: [mockTemplateResult.details[0]],
      });

      const result = await handler.execute(command);

      expect(result).toBeDefined();
    });

    it('should create template without description', async () => {
      const command = new CreateTemplateCommand(
        'Test Template',
        'COM-00000001',
        RiskLevel.LOW,
        [{ lineId: 1, name: 'Bonds', weightage: 100 }],
        undefined,
      );

      templateRepository.createTemplate.mockResolvedValue(mockTemplateResult);

      await handler.execute(command);

      expect(templateRepository.createTemplate).toHaveBeenCalledWith(
        expect.objectContaining({
          description: undefined,
        }),
      );
    });
  });
});
