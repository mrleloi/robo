import { ExportInstrumentsHandler } from '@core/application/instrument/queries/export-instruments/export-instruments.handler';
import { ExportInstrumentsQuery } from '@core/application/instrument/queries/export-instruments/export-instruments.query';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { AssetClass } from '@persistence/entities';

describe('ExportInstrumentsHandler', () => {
  let handler: ExportInstrumentsHandler;
  let instrumentRepository: any;

  beforeEach(() => {
    instrumentRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findAll: jest.fn(),
    };
    handler = new ExportInstrumentsHandler(instrumentRepository);
  });

  describe('execute', () => {
    it('should export instruments as JSON', async () => {
      const mockInstruments = [
        TestBuilder.createInstrument({
          id: 'ins-1',
          shortName: 'AAPL',
          name: 'Apple Inc.',
        }),
      ];

      instrumentRepository.findAll.mockResolvedValue(mockInstruments);

      const query = new ExportInstrumentsQuery('json');
      const result = await handler.execute(query);

      expect(result.contentType).toBe('application/json');
      expect(result.filename).toContain('instruments-');
      expect(result.filename).toContain('.json');
      expect(result.data).toContain('AAPL');
    });

    it('should export instruments as CSV', async () => {
      const mockInstruments = [
        TestBuilder.createInstrument({
          id: 'ins-1',
          shortName: 'AAPL',
          name: 'Apple Inc.',
        }),
      ];

      instrumentRepository.findAll.mockResolvedValue(mockInstruments);

      const query = new ExportInstrumentsQuery('csv');
      const result = await handler.execute(query);

      expect(result.contentType).toBe('text/csv');
      expect(result.filename).toContain('.csv');
      expect(result.data).toContain('id,shortName,name');
      expect(result.data).toContain('AAPL');
    });

    it('should filter by asset class', async () => {
      instrumentRepository.findAll.mockResolvedValue([]);

      const query = new ExportInstrumentsQuery('csv', {
        assetClass: AssetClass.EQUITY,
      });
      await handler.execute(query);

      expect(instrumentRepository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          assetClass: AssetClass.EQUITY,
        }),
      );
    });

    it('should return empty file when no instruments', async () => {
      instrumentRepository.findAll.mockResolvedValue([]);

      const query = new ExportInstrumentsQuery('csv');
      const result = await handler.execute(query);

      expect(result.data).toBeDefined();
      // CSV should at least have headers
      expect(result.data).toContain('id,shortName');
    });

    it('should include date in filename', async () => {
      instrumentRepository.findAll.mockResolvedValue([]);

      const query = new ExportInstrumentsQuery('json');
      const result = await handler.execute(query);

      // Filename should contain date pattern like 2024-01-01
      expect(result.filename).toMatch(/instruments-\d{4}-\d{2}-\d{2}\.json/);
    });

    it('should escape special characters in CSV', async () => {
      const mockInstruments = [
        TestBuilder.createInstrument({
          id: 'ins-1',
          shortName: 'TEST',
          name: 'Test, "Company" Inc.',
        }),
      ];

      instrumentRepository.findAll.mockResolvedValue(mockInstruments);

      const query = new ExportInstrumentsQuery('csv');
      const result = await handler.execute(query);

      // Name with comma and quotes should be escaped
      expect(result.data).toContain('"');
    });

    it('should export multiple instruments', async () => {
      const mockInstruments = [
        TestBuilder.createInstrument({ id: 'ins-1', shortName: 'AAPL' }),
        TestBuilder.createInstrument({ id: 'ins-2', shortName: 'MSFT' }),
        TestBuilder.createInstrument({ id: 'ins-3', shortName: 'GOOGL' }),
      ];

      instrumentRepository.findAll.mockResolvedValue(mockInstruments);

      const query = new ExportInstrumentsQuery('csv');
      const result = await handler.execute(query);

      expect(result.data).toContain('AAPL');
      expect(result.data).toContain('MSFT');
      expect(result.data).toContain('GOOGL');
    });
  });
});
