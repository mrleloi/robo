import { GetAdminAccountHoldingsHandler } from '@core/application/trading/queries/get-admin-account-holdings/get-admin-account-holdings.handler';
import { GetAdminAccountHoldingsQuery } from '@core/application/trading/queries/get-admin-account-holdings/get-admin-account-holdings.query';
import { GetAdminAccountHoldingsResult } from '@core/application/trading/queries/get-admin-account-holdings/get-admin-account-holdings.result';
import { createMockAccountHoldingRepository } from '@test/helpers';
import Decimal from 'decimal.js';

describe('GetAdminAccountHoldingsHandler', () => {
  let handler: GetAdminAccountHoldingsHandler;
  let holdingRepository: ReturnType<typeof createMockAccountHoldingRepository>;

  beforeEach(() => {
    holdingRepository = createMockAccountHoldingRepository();

    handler = new GetAdminAccountHoldingsHandler(holdingRepository);
  });

  it('should return holdings with valuation', async () => {
    holdingRepository.findByAccountWithValuation.mockResolvedValue([
      {
        holding: {
          instrumentId: 'INST-001',
          quantity: new Decimal(100),
          fValue: new Decimal(5000),
          fCurrency: 'SGD',
          instrument: {
            name: 'Fund A',
            shortName: 'FUNDA',
            assetClass: 'Equity',
            market: 'SGX',
          },
        },
        marketValue: new Decimal(6000),
        latestPrice: new Decimal(60),
        unrealizedPL: new Decimal(1000),
        unrealizedPLPercent: 20,
      },
    ]);

    const query = new GetAdminAccountHoldingsQuery('ACC-001');
    const result = await handler.execute(query);

    expect(result).toBeInstanceOf(GetAdminAccountHoldingsResult);
    expect(result.accountId).toBe('ACC-001');
    expect(result.holdings).toHaveLength(1);
    expect(result.totalMarketValue).toBe(6000);
    expect(result.totalCostBasis).toBe(5000);
    expect(result.currency).toBe('SGD');
    expect(holdingRepository.findByAccountWithValuation).toHaveBeenCalledWith(
      'ACC-001',
    );
  });

  it('should handle empty holdings', async () => {
    holdingRepository.findByAccountWithValuation.mockResolvedValue([]);

    const query = new GetAdminAccountHoldingsQuery('ACC-001');
    const result = await handler.execute(query);

    expect(result.holdings).toHaveLength(0);
    expect(result.totalMarketValue).toBe(0);
    expect(result.totalCostBasis).toBe(0);
  });

  it('should calculate totals across multiple holdings', async () => {
    holdingRepository.findByAccountWithValuation.mockResolvedValue([
      {
        holding: {
          instrumentId: 'INST-001',
          quantity: new Decimal(100),
          fValue: new Decimal(5000),
          fCurrency: 'SGD',
          instrument: { name: 'A', shortName: 'A', assetClass: '', market: '' },
        },
        marketValue: new Decimal(6000),
        latestPrice: new Decimal(60),
        unrealizedPL: new Decimal(1000),
        unrealizedPLPercent: 20,
      },
      {
        holding: {
          instrumentId: 'INST-002',
          quantity: new Decimal(200),
          fValue: new Decimal(8000),
          fCurrency: 'SGD',
          instrument: { name: 'B', shortName: 'B', assetClass: '', market: '' },
        },
        marketValue: new Decimal(10000),
        latestPrice: new Decimal(50),
        unrealizedPL: new Decimal(2000),
        unrealizedPLPercent: 25,
      },
    ]);

    const query = new GetAdminAccountHoldingsQuery('ACC-001');
    const result = await handler.execute(query);

    expect(result.totalMarketValue).toBe(16000);
    expect(result.totalCostBasis).toBe(13000);
  });
});
