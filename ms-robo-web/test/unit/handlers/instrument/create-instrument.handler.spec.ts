import { CreateInstrumentHandler } from '@core/application/instrument/commands/create-instrument/create-instrument.handler';
import { CreateInstrumentCommand } from '@core/application/instrument/commands/create-instrument/create-instrument.command';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import {
  EntityStatus,
  AssetClass,
  Market,
  RiskLevel,
} from '@persistence/entities';

describe('CreateInstrumentHandler', () => {
  let handler: CreateInstrumentHandler;
  let instrumentRepository: any;
  let idGenerator: IdGeneratorPort;
  let mockGenerate: jest.Mock;

  beforeEach(() => {
    mockGenerate = jest.fn();
    instrumentRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      create: jest.fn(),
    };
    idGenerator = {
      generate: mockGenerate,
      generateBatch: jest.fn(),
    } as unknown as IdGeneratorPort;
    handler = new CreateInstrumentHandler(instrumentRepository, idGenerator);
  });

  describe('execute', () => {
    it('should create instrument with all required fields', async () => {
      const savedInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
        shortName: 'AAPL',
        name: 'Apple Inc.',
      });

      mockGenerate.mockResolvedValue('ins-123');
      instrumentRepository.create.mockResolvedValue(savedInstrument);

      const command = new CreateInstrumentCommand('AAPL', 'Apple Inc.');
      const result = await handler.execute(command);

      expect(mockGenerate).toHaveBeenCalledWith('Instrument');
      expect(instrumentRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'ins-123',
          shortName: 'AAPL',
          name: 'Apple Inc.',
          status: EntityStatus.ACTIVE,
        }),
      );
      expect(result.id).toBe('ins-123');
      expect(result.shortName).toBe('AAPL');
    });

    it('should create instrument with all optional fields', async () => {
      const savedInstrument = TestBuilder.createInstrument({
        id: 'ins-456',
        shortName: 'MSFT',
        name: 'Microsoft Corporation',
        ticker: 'MSFT',
        isin: 'US5949181045',
        currency: 'USD',
        size: 100,
        expiryDate: new Date('2025-12-31'),
        assetClass: AssetClass.EQUITY,
        market: Market.NYSE,
        productClass: 'stock',
        productType: 'equity',
        sector: 'technology',
        riskLevel: RiskLevel.MEDIUM,
        status: EntityStatus.ACTIVE,
      });

      mockGenerate.mockResolvedValue('ins-456');
      instrumentRepository.create.mockResolvedValue(savedInstrument);

      const expiryDate = new Date('2025-12-31');
      const command = new CreateInstrumentCommand(
        'MSFT',
        'Microsoft Corporation',
        'MSFT',
        'US5949181045',
        'USD',
        100,
        expiryDate,
        AssetClass.EQUITY,
        Market.NYSE,
        'stock',
        'equity' as any,
        'technology',
        RiskLevel.MEDIUM,
        EntityStatus.ACTIVE,
      );
      const result = await handler.execute(command);

      expect(instrumentRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          ticker: 'MSFT',
          isin: 'US5949181045',
          currency: 'USD',
          size: 100,
        }),
      );
      expect(result.ticker).toBe('MSFT');
    });

    it('should default status to ACTIVE if not provided', async () => {
      const savedInstrument = TestBuilder.createInstrument({
        id: 'ins-789',
        status: EntityStatus.ACTIVE,
      });

      mockGenerate.mockResolvedValue('ins-789');
      instrumentRepository.create.mockResolvedValue(savedInstrument);

      const command = new CreateInstrumentCommand('TEST', 'Test Instrument');
      await handler.execute(command);

      expect(instrumentRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          status: EntityStatus.ACTIVE,
        }),
      );
    });

    it('should allow custom status', async () => {
      const savedInstrument = TestBuilder.createInstrument({
        id: 'ins-999',
        status: EntityStatus.INACTIVE,
      });

      mockGenerate.mockResolvedValue('ins-999');
      instrumentRepository.create.mockResolvedValue(savedInstrument);

      const command = new CreateInstrumentCommand(
        'INACTIVE',
        'Inactive Instrument',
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
      await handler.execute(command);

      expect(instrumentRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          status: EntityStatus.INACTIVE,
        }),
      );
    });
  });
});
