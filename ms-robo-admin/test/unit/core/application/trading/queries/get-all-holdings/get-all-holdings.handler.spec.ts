import { GetAllHoldingsHandler } from '@core/application/trading/queries/get-all-holdings/get-all-holdings.handler';
import { GetAllHoldingsQuery } from '@core/application/trading/queries/get-all-holdings/get-all-holdings.query';
import { GetAllHoldingsResult } from '@core/application/trading/queries/get-all-holdings/get-all-holdings.result';
import { createMockAccountHoldingRepository } from '@test/helpers';
import Decimal from 'decimal.js';

describe('GetAllHoldingsHandler', () => {
  let handler: GetAllHoldingsHandler;
  let holdingRepository: ReturnType<typeof createMockAccountHoldingRepository>;

  beforeEach(() => {
    holdingRepository = createMockAccountHoldingRepository();

    handler = new GetAllHoldingsHandler(holdingRepository);
  });

  it('should return paginated holdings', async () => {
    holdingRepository.findAllPaginated.mockResolvedValue({
      data: [
        {
          id: 'HOLD-001',
          accountId: 'ACC-001',
          account: { name: 'Account One' },
          instrumentId: 'INST-001',
          instrument: { name: 'Fund A', shortName: 'FUNDA' },
          tradeSource: 'INTERNAL',
          quantity: new Decimal(100),
          fLastDonePrice: new Decimal(50),
          bLastDonePrice: new Decimal(50),
          fValue: new Decimal(5000),
          bValue: new Decimal(5000),
          fCurrency: 'SGD',
          bCurrency: 'SGD',
          fbCurrRate: new Decimal(1),
          lastBizDate: new Date(),
          createdAt: new Date(),
          updatedAt: null,
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    });

    const query = new GetAllHoldingsQuery();
    const result = await handler.execute(query);

    expect(result).toBeInstanceOf(GetAllHoldingsResult);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].accountName).toBe('Account One');
    expect(result.items[0].instrumentName).toBe('Fund A');
    expect(result.items[0].quantity).toBe(100);
    expect(result.total).toBe(1);
  });

  it('should pass query params to repository', async () => {
    holdingRepository.findAllPaginated.mockResolvedValue({
      data: [],
      total: 0,
      page: 2,
      limit: 10,
      totalPages: 0,
    });

    const query = new GetAllHoldingsQuery(
      2,
      10,
      'quantity',
      'ASC',
      'ACC-001',
      'INST-001',
    );
    await handler.execute(query);

    expect(holdingRepository.findAllPaginated).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 2,
        limit: 10,
        sortBy: 'quantity',
        sortOrder: 'ASC',
        accountId: 'ACC-001',
        instrumentId: 'INST-001',
      }),
    );
  });

  it('should handle null relations and decimal fields', async () => {
    holdingRepository.findAllPaginated.mockResolvedValue({
      data: [
        {
          id: 'HOLD-001',
          accountId: 'ACC-001',
          account: null,
          instrumentId: 'INST-001',
          instrument: null,
          tradeSource: 'EXTERNAL',
          quantity: null,
          fLastDonePrice: null,
          bLastDonePrice: null,
          fValue: null,
          bValue: null,
          fCurrency: 'SGD',
          bCurrency: 'SGD',
          fbCurrRate: null,
          lastBizDate: new Date(),
          createdAt: new Date(),
          updatedAt: null,
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    });

    const query = new GetAllHoldingsQuery();
    const result = await handler.execute(query);

    expect(result.items[0].accountName).toBeNull();
    expect(result.items[0].instrumentName).toBeNull();
    expect(result.items[0].quantity).toBe(0);
    expect(result.items[0].fValue).toBeNull();
  });
});
