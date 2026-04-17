import { BulkImportInstrumentsHandler } from '@core/application/instrument/commands/bulk-import-instruments/bulk-import-instruments.handler';
import {
  BulkImportInstrumentsCommand,
  InstrumentImportRow,
} from '@core/application/instrument/commands/bulk-import-instruments/bulk-import-instruments.command';
import {
  AssetClass,
  Market,
  InstrumentType,
  RiskLevel,
  EntityStatus,
} from '@persistence/entities';
import type { InstrumentRepository } from '@persistence/repositories/abstracts';
import type { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import {
  createMockInstrumentRepository,
  createMockIdGeneratorPort,
} from '@test/helpers';

describe('BulkImportInstrumentsHandler', () => {
  let handler: BulkImportInstrumentsHandler;
  let repository: jest.Mocked<InstrumentRepository>;
  let idGenerator: jest.Mocked<IdGeneratorPort>;

  const validRow: InstrumentImportRow = {
    shortName: 'AAPL',
    name: 'Apple Inc.',
    ticker: 'AAPL',
    isin: 'US0378331005',
    currency: 'USD',
    assetClass: AssetClass.EQUITY,
    market: Market.NYSE,
    productType: InstrumentType.COMMON_STOCK,
    riskLevel: RiskLevel.MEDIUM,
    status: EntityStatus.ACTIVE,
  };

  beforeEach(() => {
    repository = createMockInstrumentRepository();
    idGenerator = createMockIdGeneratorPort();

    handler = new BulkImportInstrumentsHandler(repository, idGenerator);
  });

  describe('execute', () => {
    it('should create instruments in create mode', async () => {
      // Arrange
      const command = new BulkImportInstrumentsCommand([validRow], 'create');

      idGenerator.generate.mockResolvedValue('INS-00000001');
      repository.createMany.mockResolvedValue([] as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.total).toBe(1);
      expect(result.created).toBe(1);
      expect(result.updated).toBe(0);
      expect(result.failed).toBe(0);
      expect(result.errors).toHaveLength(0);
    });

    it('should update existing instruments in upsert mode', async () => {
      // Arrange
      const command = new BulkImportInstrumentsCommand([validRow], 'upsert');

      const existingInstrument = { id: 'INS-00000001', ticker: 'AAPL' };
      repository.findByTickerOrIsin.mockResolvedValue(
        existingInstrument as any,
      );
      repository.update.mockResolvedValue(existingInstrument as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.total).toBe(1);
      expect(result.created).toBe(0);
      expect(result.updated).toBe(1);
      expect(result.failed).toBe(0);
    });

    it('should create new instruments in upsert mode when not found', async () => {
      // Arrange
      const command = new BulkImportInstrumentsCommand([validRow], 'upsert');

      repository.findByTickerOrIsin.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('INS-00000001');
      repository.createMany.mockResolvedValue([] as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.created).toBe(1);
      expect(result.updated).toBe(0);
    });

    it('should report validation errors for invalid rows', async () => {
      // Arrange
      const invalidRow: InstrumentImportRow = {
        shortName: '', // Invalid - empty
        name: 'Test',
      };

      const command = new BulkImportInstrumentsCommand([invalidRow], 'create');

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.total).toBe(1);
      expect(result.created).toBe(0);
      expect(result.failed).toBe(1);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].field).toBe('shortName');
    });

    it('should report error for missing name', async () => {
      // Arrange
      const invalidRow: InstrumentImportRow = {
        shortName: 'TEST',
        name: '', // Invalid - empty
      };

      const command = new BulkImportInstrumentsCommand([invalidRow], 'create');

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.failed).toBe(1);
      expect(result.errors.some((e) => e.field === 'name')).toBe(true);
    });

    it('should report error for invalid assetClass', async () => {
      // Arrange
      const invalidRow: InstrumentImportRow = {
        shortName: 'TEST',
        name: 'Test',
        assetClass: 'INVALID_CLASS' as any,
      };

      const command = new BulkImportInstrumentsCommand([invalidRow], 'create');

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.failed).toBe(1);
      expect(result.errors.some((e) => e.field === 'assetClass')).toBe(true);
    });

    it('should report error for invalid market', async () => {
      // Arrange
      const invalidRow: InstrumentImportRow = {
        shortName: 'TEST',
        name: 'Test',
        market: 'INVALID_MARKET' as any,
      };

      const command = new BulkImportInstrumentsCommand([invalidRow], 'create');

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.failed).toBe(1);
      expect(result.errors.some((e) => e.field === 'market')).toBe(true);
    });

    it('should report error for invalid riskLevel', async () => {
      // Arrange
      const invalidRow: InstrumentImportRow = {
        shortName: 'TEST',
        name: 'Test',
        riskLevel: 'INVALID_RISK' as any,
      };

      const command = new BulkImportInstrumentsCommand([invalidRow], 'create');

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.failed).toBe(1);
      expect(result.errors.some((e) => e.field === 'riskLevel')).toBe(true);
    });

    it('should report error for invalid date format', async () => {
      // Arrange
      const invalidRow: InstrumentImportRow = {
        shortName: 'TEST',
        name: 'Test',
        expiryDate: 'not-a-date',
      };

      const command = new BulkImportInstrumentsCommand([invalidRow], 'create');

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.failed).toBe(1);
      expect(result.errors.some((e) => e.field === 'expiryDate')).toBe(true);
    });

    it('should process multiple instruments', async () => {
      // Arrange
      const rows: InstrumentImportRow[] = [
        { shortName: 'AAPL', name: 'Apple Inc.' },
        { shortName: 'MSFT', name: 'Microsoft Corporation' },
        { shortName: 'GOOGL', name: 'Alphabet Inc.' },
      ];

      const command = new BulkImportInstrumentsCommand(rows, 'create');

      idGenerator.generate
        .mockResolvedValueOnce('INS-00000001')
        .mockResolvedValueOnce('INS-00000002')
        .mockResolvedValueOnce('INS-00000003');
      repository.createMany.mockResolvedValue([] as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.total).toBe(3);
      expect(result.created).toBe(3);
    });

    it('should handle mixed valid and invalid rows', async () => {
      // Arrange
      const rows: InstrumentImportRow[] = [
        { shortName: 'AAPL', name: 'Apple Inc.' }, // Valid
        { shortName: '', name: 'Invalid' }, // Invalid
        { shortName: 'MSFT', name: 'Microsoft Corporation' }, // Valid
      ];

      const command = new BulkImportInstrumentsCommand(rows, 'create');

      idGenerator.generate
        .mockResolvedValueOnce('INS-00000001')
        .mockResolvedValueOnce('INS-00000002');
      repository.createMany.mockResolvedValue([] as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.total).toBe(3);
      expect(result.created).toBe(2);
      expect(result.failed).toBe(1);
    });

    it('should use default ACTIVE status when not provided', async () => {
      // Arrange
      const row: InstrumentImportRow = {
        shortName: 'TEST',
        name: 'Test Instrument',
        // No status provided
      };

      const command = new BulkImportInstrumentsCommand([row], 'create');

      idGenerator.generate.mockResolvedValue('INS-00000001');
      repository.createMany.mockResolvedValue([] as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.createMany).toHaveBeenCalledWith([
        expect.objectContaining({
          status: EntityStatus.ACTIVE,
        }),
      ]);
    });
  });
});
