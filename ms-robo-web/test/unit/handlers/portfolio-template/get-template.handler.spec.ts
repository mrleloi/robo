import { GetTemplateHandler } from '@core/application/portfolio-template/queries/get-template/get-template.handler';
import { GetTemplateQuery } from '@core/application/portfolio-template/queries/get-template/get-template.query';
import { RiskLevel } from '@persistence/entities/enums';

describe('GetTemplateHandler', () => {
  let handler: GetTemplateHandler;
  let templateRepository: any;

  const mockTemplate = {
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
        instrument: {
          id: 'INS-001',
          shortName: 'STI ETF',
          name: 'Straits Times Index ETF',
          ticker: 'ES3',
          isin: 'SG123456',
        },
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
      findTemplateById: jest.fn(),
    };

    handler = new GetTemplateHandler(templateRepository);
  });

  describe('execute', () => {
    it('should return template when found', async () => {
      const query = new GetTemplateQuery('TPL-00000001');

      templateRepository.findTemplateById.mockResolvedValue(mockTemplate);

      const result = await handler.execute(query);

      expect(result).toBeDefined();
      expect(result?.id).toBe('TPL-00000001');
      expect(result?.name).toBe('Test Template');
      expect(result?.details).toHaveLength(2);
      expect(templateRepository.findTemplateById).toHaveBeenCalledWith(
        'TPL-00000001',
      );
    });

    it('should return null when template not found', async () => {
      const query = new GetTemplateQuery('TPL-99999999');

      templateRepository.findTemplateById.mockResolvedValue(null);

      const result = await handler.execute(query);

      expect(result).toBeNull();
    });

    it('should include instrument details when available', async () => {
      const query = new GetTemplateQuery('TPL-00000001');

      templateRepository.findTemplateById.mockResolvedValue(mockTemplate);

      const result = await handler.execute(query);

      expect(result?.details[0].instrument).toBeDefined();
      expect(result?.details[0].instrument?.shortName).toBe('STI ETF');
    });
  });
});
