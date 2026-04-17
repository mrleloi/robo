import { GetInstrumentHandler } from '@core/application/instrument/queries/get-instrument/get-instrument.handler';
import { GetInstrumentQuery } from '@core/application/instrument/queries/get-instrument/get-instrument.query';
import type { InstrumentRepository } from '@persistence/repositories/abstracts';
import { EntityStatus } from '@persistence/entities';
import { createMockInstrumentRepository } from '@test/helpers';

describe('GetInstrumentHandler', () => {
  let handler: GetInstrumentHandler;
  let instrumentRepository: jest.Mocked<InstrumentRepository>;

  const mockInstrument = {
    id: 'INS-00000001',
    name: 'Apple Inc.',
    shortName: 'AAPL',
    assetClass: 'EQUITY',
    market: 'US',
    currency: 'USD',
    status: EntityStatus.ACTIVE,
    size: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    instrumentRepository = createMockInstrumentRepository();

    handler = new GetInstrumentHandler(instrumentRepository);
  });

  describe('execute', () => {
    it('should return instrument by ID', async () => {
      // Arrange
      const query = new GetInstrumentQuery('INS-00000001');
      instrumentRepository.findById.mockResolvedValue(mockInstrument as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result!.id).toBe('INS-00000001');
      expect(result!.name).toBe('Apple Inc.');
      expect(instrumentRepository.findById).toHaveBeenCalledWith(
        'INS-00000001',
      );
    });

    it('should return null when instrument not found', async () => {
      // Arrange
      const query = new GetInstrumentQuery('INS-NONEXISTENT');
      instrumentRepository.findById.mockResolvedValue(null);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeNull();
    });

    it('should return instrument with all properties', async () => {
      // Arrange
      const query = new GetInstrumentQuery('INS-00000001');
      instrumentRepository.findById.mockResolvedValue(mockInstrument as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toMatchObject({
        id: 'INS-00000001',
        name: 'Apple Inc.',
        shortName: 'AAPL',
        assetClass: 'EQUITY',
        market: 'US',
        currency: 'USD',
        status: EntityStatus.ACTIVE,
        size: 1,
      });
    });

    it('should pass query ID to repository', async () => {
      // Arrange
      const query = new GetInstrumentQuery('INS-12345678');
      instrumentRepository.findById.mockResolvedValue(null);

      // Act
      await handler.execute(query);

      // Assert
      expect(instrumentRepository.findById).toHaveBeenCalledWith(
        'INS-12345678',
      );
      expect(instrumentRepository.findById).toHaveBeenCalledTimes(1);
    });
  });
});
