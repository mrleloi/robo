import { CreateInstrumentHandler } from '@core/application/instrument/commands/create-instrument/create-instrument.handler';
import { CreateInstrumentCommand } from '@core/application/instrument/commands/create-instrument/create-instrument.command';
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

describe('CreateInstrumentHandler', () => {
  let handler: CreateInstrumentHandler;
  let repository: jest.Mocked<InstrumentRepository>;
  let idGenerator: jest.Mocked<IdGeneratorPort>;

  const mockInstrument = {
    id: 'INS-00000001',
    shortName: 'AAPL',
    name: 'Apple Inc.',
    ticker: 'AAPL',
    isin: 'US0378331005',
    currency: 'USD',
    size: 1,
    assetClass: AssetClass.EQUITY,
    market: Market.NYSE,
    productType: InstrumentType.COMMON_STOCK,
    riskLevel: RiskLevel.MEDIUM,
    status: EntityStatus.ACTIVE,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockInstrumentRepository();
    idGenerator = createMockIdGeneratorPort();

    handler = new CreateInstrumentHandler(repository, idGenerator);
  });

  describe('execute', () => {
    it('should create instrument successfully', async () => {
      // Arrange
      const command = new CreateInstrumentCommand(
        'AAPL',
        'Apple Inc.',
        'AAPL',
        'US0378331005',
        'USD',
        1,
        undefined,
        AssetClass.EQUITY,
        Market.NYSE,
        undefined,
        InstrumentType.COMMON_STOCK,
        'Technology',
        RiskLevel.MEDIUM,
      );

      idGenerator.generate.mockResolvedValue('INS-00000001');
      repository.create.mockResolvedValue(mockInstrument as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('INS-00000001');
      expect(result.shortName).toBe('AAPL');
    });

    it('should generate unique ID for instrument', async () => {
      // Arrange
      const command = new CreateInstrumentCommand('AAPL', 'Apple Inc.');

      idGenerator.generate.mockResolvedValue('INS-00000002');
      repository.create.mockResolvedValue({
        ...mockInstrument,
        id: 'INS-00000002',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(idGenerator.generate).toHaveBeenCalledWith('Instrument');
    });

    it('should create instrument with minimal required fields', async () => {
      // Arrange
      const command = new CreateInstrumentCommand(
        'MSFT',
        'Microsoft Corporation',
      );

      idGenerator.generate.mockResolvedValue('INS-00000003');
      repository.create.mockResolvedValue({
        id: 'INS-00000003',
        shortName: 'MSFT',
        name: 'Microsoft Corporation',
        status: EntityStatus.ACTIVE,
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'INS-00000003',
          shortName: 'MSFT',
          name: 'Microsoft Corporation',
          status: EntityStatus.ACTIVE,
        }),
      );
    });

    it('should use provided status if specified', async () => {
      // Arrange
      const command = new CreateInstrumentCommand(
        'TEST',
        'Test Instrument',
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        EntityStatus.INACTIVE,
      );

      idGenerator.generate.mockResolvedValue('INS-00000004');
      repository.create.mockResolvedValue({
        id: 'INS-00000004',
        shortName: 'TEST',
        name: 'Test Instrument',
        status: EntityStatus.INACTIVE,
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          status: EntityStatus.INACTIVE,
        }),
      );
    });

    it('should pass all optional fields to repository', async () => {
      // Arrange
      const expiryDate = new Date('2025-12-31');
      const command = new CreateInstrumentCommand(
        'BOND1',
        'Corporate Bond',
        'BOND1',
        'US123456789',
        'USD',
        1000,
        expiryDate,
        AssetClass.BOND,
        Market.NYSE,
        'Corporate',
        InstrumentType.CORPORATE_BOND,
        'Finance',
        RiskLevel.LOW,
        EntityStatus.ACTIVE,
      );

      idGenerator.generate.mockResolvedValue('INS-00000005');
      repository.create.mockResolvedValue({
        ...mockInstrument,
        id: 'INS-00000005',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          shortName: 'BOND1',
          name: 'Corporate Bond',
          ticker: 'BOND1',
          isin: 'US123456789',
          currency: 'USD',
          size: 1000,
          expiryDate,
          assetClass: AssetClass.BOND,
          market: Market.NYSE,
          productClass: 'Corporate',
          productType: InstrumentType.CORPORATE_BOND,
          sector: 'Finance',
          riskLevel: RiskLevel.LOW,
        }),
      );
    });
  });
});
