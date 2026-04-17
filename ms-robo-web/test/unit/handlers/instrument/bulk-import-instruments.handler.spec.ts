import { BulkImportInstrumentsHandler } from '@core/application/instrument/commands/bulk-import-instruments/bulk-import-instruments.handler';
import { BulkImportInstrumentsCommand } from '@core/application/instrument/commands/bulk-import-instruments/bulk-import-instruments.command';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import {
  AssetClass,
  Market,
  RiskLevel,
  EntityStatus,
} from '@persistence/entities';

describe('BulkImportInstrumentsHandler', () => {
  let handler: BulkImportInstrumentsHandler;
  let instrumentRepository: any;
  let idGenerator: IdGeneratorPort;
  let mockGenerate: jest.Mock;

  beforeEach(() => {
    mockGenerate = jest.fn();
    instrumentRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findByTickerOrIsin: jest.fn(),
      createMany: jest.fn(),
      update: jest.fn(),
    };
    idGenerator = {
      generate: mockGenerate,
      generateBatch: jest.fn(),
    } as unknown as IdGeneratorPort;
    handler = new BulkImportInstrumentsHandler(
      instrumentRepository,
      idGenerator,
    );
  });

  describe('execute', () => {
    it('should create instruments in create mode', async () => {
      mockGenerate
        .mockResolvedValueOnce('ins-1')
        .mockResolvedValueOnce('ins-2');
      instrumentRepository.createMany.mockResolvedValue(undefined);

      const command = new BulkImportInstrumentsCommand(
        [
          { shortName: 'AAPL', name: 'Apple Inc.' },
          { shortName: 'MSFT', name: 'Microsoft Corporation' },
        ],
        'create',
      );

      const result = await handler.execute(command);

      expect(result.total).toBe(2);
      expect(result.created).toBe(2);
      expect(result.updated).toBe(0);
      expect(result.failed).toBe(0);
      expect(instrumentRepository.createMany).toHaveBeenCalled();
    });

    it('should upsert instruments in upsert mode', async () => {
      const existingInstrument = TestBuilder.createInstrument({
        id: 'ins-existing',
        ticker: 'AAPL',
      });

      mockGenerate.mockResolvedValue('ins-new');
      instrumentRepository.findByTickerOrIsin
        .mockResolvedValueOnce(existingInstrument) // AAPL exists
        .mockResolvedValueOnce(null); // MSFT doesn't exist
      instrumentRepository.createMany.mockResolvedValue(undefined);
      instrumentRepository.update.mockResolvedValue(undefined);

      const command = new BulkImportInstrumentsCommand(
        [
          { shortName: 'AAPL', name: 'Apple Inc.', ticker: 'AAPL' },
          { shortName: 'MSFT', name: 'Microsoft Corporation', ticker: 'MSFT' },
        ],
        'upsert',
      );

      const result = await handler.execute(command);

      expect(result.total).toBe(2);
      expect(result.created).toBe(1);
      expect(result.updated).toBe(1);
      expect(result.failed).toBe(0);
    });

    it('should validate required fields', async () => {
      const command = new BulkImportInstrumentsCommand(
        [
          { shortName: '', name: 'Apple Inc.' }, // missing shortName
          { shortName: 'MSFT', name: '' }, // missing name
        ],
        'create',
      );

      const result = await handler.execute(command);

      expect(result.total).toBe(2);
      expect(result.created).toBe(0);
      expect(result.failed).toBe(2);
      expect(result.errors).toHaveLength(2);
    });

    it('should validate asset class enum', async () => {
      const command = new BulkImportInstrumentsCommand(
        [{ shortName: 'TEST', name: 'Test', assetClass: 'invalid_class' }],
        'create',
      );

      const result = await handler.execute(command);

      expect(result.failed).toBe(1);
      expect(result.errors[0].field).toBe('assetClass');
    });

    it('should validate market enum', async () => {
      const command = new BulkImportInstrumentsCommand(
        [{ shortName: 'TEST', name: 'Test', market: 'invalid_market' }],
        'create',
      );

      const result = await handler.execute(command);

      expect(result.failed).toBe(1);
      expect(result.errors[0].field).toBe('market');
    });

    it('should validate risk level enum', async () => {
      const command = new BulkImportInstrumentsCommand(
        [{ shortName: 'TEST', name: 'Test', riskLevel: 'invalid_risk' }],
        'create',
      );

      const result = await handler.execute(command);

      expect(result.failed).toBe(1);
      expect(result.errors[0].field).toBe('riskLevel');
    });

    it('should validate date format', async () => {
      const command = new BulkImportInstrumentsCommand(
        [{ shortName: 'TEST', name: 'Test', expiryDate: 'not-a-date' }],
        'create',
      );

      const result = await handler.execute(command);

      expect(result.failed).toBe(1);
      expect(result.errors[0].field).toBe('expiryDate');
    });

    it('should accept valid enum values', async () => {
      mockGenerate.mockResolvedValue('ins-123');
      instrumentRepository.createMany.mockResolvedValue(undefined);

      const command = new BulkImportInstrumentsCommand(
        [
          {
            shortName: 'TEST',
            name: 'Test Instrument',
            assetClass: AssetClass.EQUITY,
            market: Market.NYSE,
            riskLevel: RiskLevel.MEDIUM,
            status: EntityStatus.ACTIVE,
          },
        ],
        'create',
      );

      const result = await handler.execute(command);

      expect(result.failed).toBe(0);
      expect(result.created).toBe(1);
    });

    it('should handle empty import', async () => {
      const command = new BulkImportInstrumentsCommand([], 'create');

      const result = await handler.execute(command);

      expect(result.total).toBe(0);
      expect(result.created).toBe(0);
      expect(result.errors).toHaveLength(0);
    });

    it('should include row number in validation errors', async () => {
      const command = new BulkImportInstrumentsCommand(
        [
          { shortName: 'VALID', name: 'Valid Instrument' },
          { shortName: '', name: 'Missing ShortName' }, // row 2
          { shortName: 'ANOTHER', name: 'Another Valid' },
        ],
        'create',
      );

      mockGenerate.mockResolvedValue('ins-123');
      instrumentRepository.createMany.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.failed).toBe(1);
      expect(result.errors[0].row).toBe(2);
    });

    it('should parse optional fields correctly', async () => {
      mockGenerate.mockResolvedValue('ins-123');
      instrumentRepository.createMany.mockResolvedValue(undefined);

      const command = new BulkImportInstrumentsCommand(
        [
          {
            shortName: 'TEST',
            name: 'Test',
            ticker: 'TEST',
            isin: 'US1234567890',
            currency: 'USD',
            size: 100,
            expiryDate: '2025-12-31',
            sector: 'technology',
          },
        ],
        'create',
      );

      const result = await handler.execute(command);

      expect(result.created).toBe(1);
      expect(instrumentRepository.createMany).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            ticker: 'TEST',
            isin: 'US1234567890',
            currency: 'USD',
            size: 100,
          }),
        ]),
      );
    });
  });
});
