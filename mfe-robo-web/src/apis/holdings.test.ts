import { apiManager } from '@/managers/apiManager';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getAccountHoldings, getAccountSummary, getValuationHistory } from './holdings';

vi.mock('@/managers/apiManager', () => ({
  apiManager: {
    get: vi.fn(),
  },
}));

describe('Holdings API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getAccountHoldings', () => {
    it('should fetch account holdings', async () => {
      const mockResponse = {
        accountId: 'acc-1',
        holdings: [{ instrumentId: 'inst-1', instrumentName: 'Apple', assetClass: 'Equity' }],
        totalMarketValue: 10000,
        totalCostBasis: 8000,
        totalUnrealizedPL: 2000,
        totalUnrealizedPLPercent: 25,
        currency: 'SGD',
      };
      vi.mocked(apiManager.get).mockResolvedValue(mockResponse);

      const result = await getAccountHoldings('acc-1');

      expect(apiManager.get).toHaveBeenCalledWith('/v1/accounts/acc-1/holdings');
      expect(result).toEqual(mockResponse);
    });
  });

  describe('getAccountSummary', () => {
    it('should fetch account summary', async () => {
      const mockResponse = {
        accountId: 'acc-1',
        accountName: 'Test',
        totalValue: 15000,
        cashBalance: 5000,
        holdingsValue: 10000,
        totalCostBasis: 8000,
        totalUnrealizedPL: 2000,
        totalUnrealizedPLPercent: 25,
        holdingsCount: 3,
        openOrdersCount: 0,
        currency: 'SGD',
      };
      vi.mocked(apiManager.get).mockResolvedValue(mockResponse);

      const result = await getAccountSummary('acc-1');

      expect(apiManager.get).toHaveBeenCalledWith('/v1/accounts/acc-1/summary');
      expect(result).toEqual(mockResponse);
    });
  });

  describe('getValuationHistory', () => {
    it('should fetch valuation history with default months', async () => {
      const mockResponse = {
        accountId: 'acc-1',
        data: [{ date: '2025-01-31', totalValue: 75000 }],
        currency: 'SGD',
      };
      vi.mocked(apiManager.get).mockResolvedValue(mockResponse);

      const result = await getValuationHistory('acc-1');

      expect(apiManager.get).toHaveBeenCalledWith('/v1/accounts/acc-1/valuation-history', {
        params: { months: 12 },
      });
      expect(result).toEqual(mockResponse);
    });

    it('should accept custom months parameter', async () => {
      vi.mocked(apiManager.get).mockResolvedValue({
        accountId: 'acc-1',
        data: [],
        currency: 'SGD',
      });

      await getValuationHistory('acc-1', 6);

      expect(apiManager.get).toHaveBeenCalledWith('/v1/accounts/acc-1/valuation-history', {
        params: { months: 6 },
      });
    });
  });
});
