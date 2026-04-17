import { GetInstrumentsHandler } from '@core/application/instrument/queries/get-instruments/get-instruments.handler';
import { GetInstrumentsQuery } from '@core/application/instrument/queries/get-instruments/get-instruments.query';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { AssetClass, Market } from '@persistence/entities';

describe('GetInstrumentsHandler', () => {
  let handler: GetInstrumentsHandler;
  let instrumentRepository: any;

  beforeEach(() => {
    instrumentRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findAll: jest.fn(),
      count: jest.fn(),
    };
    handler = new GetInstrumentsHandler(instrumentRepository);
  });

  describe('execute', () => {
    it('should return paginated instruments', async () => {
      const mockInstruments = [
        TestBuilder.createInstrument({ id: 'ins-1' }),
        TestBuilder.createInstrument({ id: 'ins-2' }),
      ];

      instrumentRepository.findAll.mockResolvedValue(mockInstruments);
      instrumentRepository.count.mockResolvedValue(2);

      const query = new GetInstrumentsQuery({ page: 1, limit: 10 });
      const result = await handler.execute(query);

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
      expect(result.totalPages).toBe(1);
    });

    it('should calculate correct pagination', async () => {
      instrumentRepository.findAll.mockResolvedValue([]);
      instrumentRepository.count.mockResolvedValue(25);

      const query = new GetInstrumentsQuery({ page: 2, limit: 10 });
      const result = await handler.execute(query);

      expect(instrumentRepository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 10, // (page - 1) * limit
          take: 10,
        }),
      );
      expect(result.page).toBe(2);
      expect(result.totalPages).toBe(3);
    });

    it('should filter by asset class', async () => {
      instrumentRepository.findAll.mockResolvedValue([]);
      instrumentRepository.count.mockResolvedValue(0);

      const query = new GetInstrumentsQuery(
        { page: 1, limit: 10 },
        { assetClass: AssetClass.EQUITY },
      );
      await handler.execute(query);

      expect(instrumentRepository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          assetClass: AssetClass.EQUITY,
        }),
      );
      expect(instrumentRepository.count).toHaveBeenCalledWith(
        expect.objectContaining({
          assetClass: AssetClass.EQUITY,
        }),
      );
    });

    it('should filter by market', async () => {
      instrumentRepository.findAll.mockResolvedValue([]);
      instrumentRepository.count.mockResolvedValue(0);

      const query = new GetInstrumentsQuery(
        { page: 1, limit: 10 },
        { market: Market.NYSE },
      );
      await handler.execute(query);

      expect(instrumentRepository.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          market: Market.NYSE,
        }),
      );
    });

    it('should use default pagination values for undefined fields', async () => {
      instrumentRepository.findAll.mockResolvedValue([]);
      instrumentRepository.count.mockResolvedValue(0);

      const query = new GetInstrumentsQuery({
        page: undefined as any,
        limit: undefined as any,
      });
      const result = await handler.execute(query);

      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
    });

    it('should return empty result when no instruments', async () => {
      instrumentRepository.findAll.mockResolvedValue([]);
      instrumentRepository.count.mockResolvedValue(0);

      const query = new GetInstrumentsQuery({ page: 1, limit: 10 });
      const result = await handler.execute(query);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.totalPages).toBe(0);
    });
  });
});
