import { ExportInstrumentsHandler } from '@core/application/instrument/queries/export-instruments/export-instruments.handler';
import { ExportInstrumentsQuery } from '@core/application/instrument/queries/export-instruments/export-instruments.query';
import { AssetClass, Market, EntityStatus } from '@persistence/entities';
import type { InstrumentRepository } from '@persistence/repositories/abstracts';

describe('ExportInstrumentsHandler', () => {
  let handler: ExportInstrumentsHandler;
  let repository: jest.Mocked<InstrumentRepository>;

  const mockInstruments = [
    {
      id: 'INS-00000001',
      shortName: 'AAPL',
      name: 'Apple Inc.',
      ticker: 'AAPL',
      isin: 'US0378331005',
      currency: 'USD',
      size: 1,
      expiryDate: null,
      assetClass: AssetClass.EQUITY,
      market: Market.NYSE,
      productClass: 'Common Stock',
      productType: 'STOCK',
      sector: 'Technology',
      riskLevel: 'MEDIUM',
      status: EntityStatus.ACTIVE,
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-15'),
    },
    {
      id: 'INS-00000002',
      shortName: 'MSFT',
      name: 'Microsoft Corporation',
      ticker: 'MSFT',
      isin: 'US5949181045',
      currency: 'USD',
      size: 1,
      expiryDate: null,
      assetClass: AssetClass.EQUITY,
      market: Market.NYSE,
      productClass: 'Common Stock',
      productType: 'STOCK',
      sector: 'Technology',
      riskLevel: 'MEDIUM',
      status: EntityStatus.ACTIVE,
      createdAt: new Date('2024-01-16'),
      updatedAt: new Date('2024-01-16'),
    },
  ];

  beforeEach(() => {
    repository = {
      findById: jest.fn(),
      findAll: jest.fn(),
      findByTickerOrIsin: jest.fn(),
      hasRelatedRecords: jest.fn(),
      create: jest.fn(),
      createMany: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
    } as unknown as jest.Mocked<InstrumentRepository>;

    handler = new ExportInstrumentsHandler(repository);
  });

  describe('execute', () => {
    it('should export instruments as JSON', async () => {
      // Arrange
      const query = new ExportInstrumentsQuery('json');

      repository.findAll.mockResolvedValue(mockInstruments as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.contentType).toBe('application/json');
      expect(result.filename).toContain('.json');
      expect(result.data).toContain('INS-00000001');
      expect(result.data).toContain('Apple Inc.');
    });

    it('should export instruments as CSV', async () => {
      // Arrange
      const query = new ExportInstrumentsQuery('csv');

      repository.findAll.mockResolvedValue(mockInstruments as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.contentType).toBe('text/csv');
      expect(result.filename).toContain('.csv');
      expect(result.data).toContain('id,shortName,name');
      expect(result.data).toContain('AAPL');
    });

    it('should include date in filename', async () => {
      // Arrange
      const query = new ExportInstrumentsQuery('json');

      repository.findAll.mockResolvedValue(mockInstruments as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.filename).toMatch(
        /instruments-\d{4}-\d{2}-\d{2}\.(json|csv)/,
      );
    });

    it('should apply filter options', async () => {
      // Arrange
      const query = new ExportInstrumentsQuery('json', {
        assetClass: AssetClass.EQUITY,
        market: Market.NYSE,
      });

      repository.findAll.mockResolvedValue(mockInstruments as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findAll).toHaveBeenCalledWith({
        assetClass: AssetClass.EQUITY,
        market: Market.NYSE,
      });
    });

    it('should handle empty result', async () => {
      // Arrange
      const query = new ExportInstrumentsQuery('json');

      repository.findAll.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data).toBe('[]');
    });

    it('should handle null filter options', async () => {
      // Arrange
      const query = new ExportInstrumentsQuery('csv', null);

      repository.findAll.mockResolvedValue(mockInstruments as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findAll).toHaveBeenCalledWith({
        assetClass: undefined,
        market: undefined,
      });
    });

    it('should escape CSV special characters', async () => {
      // Arrange
      const instrumentWithSpecialChars = [
        {
          ...mockInstruments[0],
          name: 'Apple, Inc. "The Company"',
        },
      ];

      const query = new ExportInstrumentsQuery('csv');

      repository.findAll.mockResolvedValue(instrumentWithSpecialChars as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data).toContain('"Apple, Inc. ""The Company"""');
    });

    it('should format expiry date correctly in JSON', async () => {
      // Arrange
      const instrumentWithExpiry = [
        {
          ...mockInstruments[0],
          expiryDate: new Date('2025-12-31'),
        },
      ];

      const query = new ExportInstrumentsQuery('json');

      repository.findAll.mockResolvedValue(instrumentWithExpiry as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      const parsed = JSON.parse(result.data);
      expect(parsed[0].expiryDate).toBe('2025-12-31');
    });

    it('should format expiry date correctly in CSV', async () => {
      // Arrange
      const instrumentWithExpiry = [
        {
          ...mockInstruments[0],
          expiryDate: new Date('2025-12-31'),
        },
      ];

      const query = new ExportInstrumentsQuery('csv');

      repository.findAll.mockResolvedValue(instrumentWithExpiry as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data).toContain('2025-12-31');
    });

    it('should handle null values in export', async () => {
      // Arrange
      const instrumentWithNulls = [
        {
          ...mockInstruments[0],
          ticker: null,
          isin: null,
          sector: null,
        },
      ];

      const query = new ExportInstrumentsQuery('csv');

      repository.findAll.mockResolvedValue(instrumentWithNulls as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      // Should not throw and should handle nulls gracefully
      expect(result.data).toBeDefined();
    });
  });
});
