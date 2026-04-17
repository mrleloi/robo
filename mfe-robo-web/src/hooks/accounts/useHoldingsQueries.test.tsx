import type { ReactNode } from 'react';

import * as holdingsApi from '@/apis/holdings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type {
  AccountHoldingsResponse,
  AccountSummaryResponse,
  ValuationHistoryResponse,
} from '@/types/holdings';

import { useAccountHoldings, useAccountSummary, useValuationHistory } from './useHoldingsQueries';

vi.mock('@/apis/holdings');

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return Wrapper;
}

describe('useHoldingsQueries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('useAccountHoldings', () => {
    const mockResponse: AccountHoldingsResponse = {
      accountId: 'acc-1',
      holdings: [
        {
          instrumentId: 'inst-1',
          instrumentName: 'Apple Inc',
          instrumentSymbol: 'AAPL',
          assetClass: 'Equity',
          market: 'US',
          quantity: 10,
          averageCost: 150,
          costBasis: 1500,
          latestPrice: 180,
          marketValue: 1800,
          unrealizedPL: 300,
          unrealizedPLPercent: 20,
          currency: 'USD',
          weight: 50,
        },
      ],
      totalMarketValue: 1800,
      totalCostBasis: 1500,
      totalUnrealizedPL: 300,
      totalUnrealizedPLPercent: 20,
      currency: 'USD',
    };

    it('should fetch holdings for a valid account', async () => {
      vi.mocked(holdingsApi.getAccountHoldings).mockResolvedValue(mockResponse);

      const { result } = renderHook(() => useAccountHoldings('acc-1'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(holdingsApi.getAccountHoldings).toHaveBeenCalledWith('acc-1');
      expect(result.current.data).toEqual(mockResponse);
    });

    it('should not fetch when accountId is empty', () => {
      const { result } = renderHook(() => useAccountHoldings(''), {
        wrapper: createWrapper(),
      });

      expect(result.current.isFetching).toBe(false);
      expect(holdingsApi.getAccountHoldings).not.toHaveBeenCalled();
    });
  });

  describe('useAccountSummary', () => {
    const mockResponse: AccountSummaryResponse = {
      accountId: 'acc-1',
      accountName: 'Test Account',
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

    it('should fetch summary for a valid account', async () => {
      vi.mocked(holdingsApi.getAccountSummary).mockResolvedValue(mockResponse);

      const { result } = renderHook(() => useAccountSummary('acc-1'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(holdingsApi.getAccountSummary).toHaveBeenCalledWith('acc-1');
      expect(result.current.data).toEqual(mockResponse);
    });

    it('should not fetch when accountId is empty', () => {
      const { result } = renderHook(() => useAccountSummary(''), {
        wrapper: createWrapper(),
      });

      expect(result.current.isFetching).toBe(false);
      expect(holdingsApi.getAccountSummary).not.toHaveBeenCalled();
    });
  });

  describe('useValuationHistory', () => {
    const mockResponse: ValuationHistoryResponse = {
      accountId: 'acc-1',
      data: [
        { date: '2025-01-31', totalValue: 75000 },
        { date: '2025-02-28', totalValue: 78000 },
      ],
      currency: 'SGD',
    };

    it('should fetch valuation history for a valid account', async () => {
      vi.mocked(holdingsApi.getValuationHistory).mockResolvedValue(mockResponse);

      const { result } = renderHook(() => useValuationHistory('acc-1'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(holdingsApi.getValuationHistory).toHaveBeenCalledWith('acc-1');
      expect(result.current.data).toEqual(mockResponse);
    });

    it('should not fetch when accountId is empty', () => {
      const { result } = renderHook(() => useValuationHistory(''), {
        wrapper: createWrapper(),
      });

      expect(result.current.isFetching).toBe(false);
      expect(holdingsApi.getValuationHistory).not.toHaveBeenCalled();
    });

    it('should handle API errors', async () => {
      vi.mocked(holdingsApi.getValuationHistory).mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => useValuationHistory('acc-1'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isError).toBe(true));

      expect(result.current.error).toEqual(new Error('Network error'));
    });
  });
});
