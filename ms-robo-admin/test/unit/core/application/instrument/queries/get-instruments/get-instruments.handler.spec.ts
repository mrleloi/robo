import { GetInstrumentsHandler } from '@core/application/instrument/queries/get-instruments/get-instruments.handler';
import { GetInstrumentsQuery } from '@core/application/instrument/queries/get-instruments/get-instruments.query';
import type { InstrumentRepository } from '@persistence/repositories/abstracts';
import { EntityStatus } from '@persistence/entities';
import { createMockInstrumentRepository } from '@test/helpers';

describe('GetInstrumentsHandler', () => {
  let handler: GetInstrumentsHandler;
  let instrumentRepository: jest.Mocked<InstrumentRepository>;

  const mockInstruments = [
    {
      id: 'INS-00000001',
      name: 'Apple Inc.',
      shortName: 'AAPL',
      assetClass: 'EQUITY',
      market: 'US',
      currency: 'USD',
      status: EntityStatus.ACTIVE,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'INS-00000002',
      name: 'Google LLC',
      shortName: 'GOOGL',
      assetClass: 'EQUITY',
      market: 'US',
      currency: 'USD',
      status: EntityStatus.ACTIVE,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  beforeEach(() => {
    instrumentRepository = createMockInstrumentRepository();

    handler = new GetInstrumentsHandler(instrumentRepository);
  });

  describe('execute', () => {
    it('should return paginated instruments', async () => {
      // Arrange
      const query = new GetInstrumentsQuery({ page: 1, limit: 10 }, null, null);
      instrumentRepository.findAll.mockResolvedValue(mockInstruments as any);
      instrumentRepository.count.mockResolvedValue(2);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
      expect(result.totalPages).toBe(1);
    });

    it('should calculate correct pagination values', async () => {
      // Arrange
      const query = new GetInstrumentsQuery({ page: 2, limit: 5 }, null, null);
      instrumentRepository.findAll.mockResolvedValue([]);
      instrumentRepository.count.mockResolvedValue(15);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.page).toBe(2);
      expect(result.limit).toBe(5);
      expect(result.totalPages).toBe(3); // ceil(15/5) = 3
    });

    it('should apply filter options to repository', async () => {
      // Arrange
      const query = new GetInstrumentsQuery(
        { page: 1, limit: 10 },
        { assetClass: 'EQUITY' as any, market: 'US' as any },
        null,
      );
      instrumentRepository.findAll.mockResolvedValue(mockInstruments as any);
      instrumentRepository.count.mockResolvedValue(2);

      // Act
      await handler.execute(query);

      // Assert
      expect(instrumentRepository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          assetClass: 'EQUITY',
          market: 'US',
        }),
      );
    });

    it('should apply search filter to count', async () => {
      // Arrange
      const query = new GetInstrumentsQuery(
        { page: 1, limit: 10 },
        { search: 'Apple', status: EntityStatus.ACTIVE },
        null,
      );
      instrumentRepository.findAll.mockResolvedValue([
        mockInstruments[0],
      ] as any);
      instrumentRepository.count.mockResolvedValue(1);

      // Act
      await handler.execute(query);

      // Assert
      expect(instrumentRepository.count).toHaveBeenCalledWith(
        expect.objectContaining({
          search: 'Apple',
          status: EntityStatus.ACTIVE,
        }),
      );
    });

    it('should use default pagination values', async () => {
      // Arrange
      const query = new GetInstrumentsQuery(
        { page: undefined, limit: undefined } as any, // Simulating undefined values
        null,
        null,
      );
      instrumentRepository.findAll.mockResolvedValue([]);
      instrumentRepository.count.mockResolvedValue(0);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
    });

    it('should calculate skip value correctly', async () => {
      // Arrange
      const query = new GetInstrumentsQuery({ page: 3, limit: 20 }, null, null);
      instrumentRepository.findAll.mockResolvedValue([]);
      instrumentRepository.count.mockResolvedValue(0);

      // Act
      await handler.execute(query);

      // Assert
      expect(instrumentRepository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 40, // (3-1) * 20
          take: 20,
        }),
      );
    });

    it('should return empty array when no instruments', async () => {
      // Arrange
      const query = new GetInstrumentsQuery({ page: 1, limit: 10 }, null, null);
      instrumentRepository.findAll.mockResolvedValue([]);
      instrumentRepository.count.mockResolvedValue(0);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.totalPages).toBe(0);
    });

    it('should handle single page result', async () => {
      // Arrange
      const query = new GetInstrumentsQuery({ page: 1, limit: 50 }, null, null);
      instrumentRepository.findAll.mockResolvedValue(mockInstruments as any);
      instrumentRepository.count.mockResolvedValue(2);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.totalPages).toBe(1);
    });
  });
});
