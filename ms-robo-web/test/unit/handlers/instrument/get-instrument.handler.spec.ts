import { GetInstrumentHandler } from '@core/application/instrument/queries/get-instrument/get-instrument.handler';
import { GetInstrumentQuery } from '@core/application/instrument/queries/get-instrument/get-instrument.query';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';

describe('GetInstrumentHandler', () => {
  let handler: GetInstrumentHandler;
  let instrumentRepository: any;

  beforeEach(() => {
    instrumentRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
    };
    handler = new GetInstrumentHandler(instrumentRepository);
  });

  describe('execute', () => {
    it('should return instrument when found', async () => {
      const mockInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
        shortName: 'AAPL',
        name: 'Apple Inc.',
      });

      instrumentRepository.findById.mockResolvedValue(mockInstrument);

      const query = new GetInstrumentQuery('ins-123');
      const result = await handler.execute(query);

      expect(instrumentRepository.findById).toHaveBeenCalledWith('ins-123');
      expect(result?.id).toBe('ins-123');
      expect(result?.shortName).toBe('AAPL');
    });

    it('should return null when instrument not found', async () => {
      instrumentRepository.findById.mockResolvedValue(null);

      const query = new GetInstrumentQuery('non-existent');
      const result = await handler.execute(query);

      expect(result).toBeNull();
    });

    it('should return instrument with all fields', async () => {
      const mockInstrument = TestBuilder.createInstrument({
        id: 'ins-456',
        shortName: 'MSFT',
        name: 'Microsoft Corporation',
        ticker: 'MSFT',
        isin: 'US5949181045',
        currency: 'USD',
        size: 100,
        assetClass: 'equity',
        market: 'nyse',
        riskLevel: 'medium',
      });

      instrumentRepository.findById.mockResolvedValue(mockInstrument);

      const query = new GetInstrumentQuery('ins-456');
      const result = await handler.execute(query);

      expect(result?.ticker).toBe('MSFT');
      expect(result?.isin).toBe('US5949181045');
      expect(result?.currency).toBe('USD');
      expect(result?.size).toBe(100);
    });
  });
});
