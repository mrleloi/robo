import type { ReactNode } from 'react';

import * as portfolioApi from '@/apis/portfolio';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useDeletePortfolio,
  useMyPortfolios,
  usePortfolio,
  useUpdatePortfolio,
  useUpdateStrategy,
} from './usePortfolioQueries';

vi.mock('@/apis/portfolio');

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return Wrapper;
}

describe('useMyPortfolios', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch portfolios successfully', async () => {
    const mockResponse = {
      data: [
        {
          id: 'p1',
          name: 'Growth',
          description: null,
          riskLevel: 'medium' as const,
          status: 'draft' as const,
          isPrimary: true,
          createdAt: '',
          updatedAt: '',
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    };
    vi.mocked(portfolioApi.getMyPortfolios).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useMyPortfolios(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(portfolioApi.getMyPortfolios).toHaveBeenCalledWith({});
    expect(result.current.data).toEqual(mockResponse);
  });
});

describe('usePortfolio', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch single portfolio', async () => {
    const mockPortfolio = {
      id: 'p1',
      name: 'Growth',
      description: null,
      riskLevel: 'medium' as const,
      status: 'draft' as const,
      isPrimary: true,
      createdAt: '',
      updatedAt: '',
    };
    vi.mocked(portfolioApi.getPortfolioById).mockResolvedValue(mockPortfolio);

    const { result } = renderHook(() => usePortfolio('p1'), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(portfolioApi.getPortfolioById).toHaveBeenCalledWith('p1');
    expect(result.current.data).toEqual(mockPortfolio);
  });

  it('should not fetch when portfolioId is null', () => {
    const { result } = renderHook(() => usePortfolio(null), { wrapper: createWrapper() });

    expect(result.current.fetchStatus).toBe('idle');
    expect(portfolioApi.getPortfolioById).not.toHaveBeenCalled();
  });
});

describe('useUpdatePortfolio', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should update portfolio', async () => {
    const mockPortfolio = {
      id: 'p1',
      name: 'Updated',
      description: null,
      riskLevel: 'medium' as const,
      status: 'active' as const,
      isPrimary: true,
      createdAt: '',
      updatedAt: '',
    };
    vi.mocked(portfolioApi.updatePortfolio).mockResolvedValue(mockPortfolio);

    const { result } = renderHook(() => useUpdatePortfolio(), { wrapper: createWrapper() });

    await act(async () => {
      result.current.mutate({ portfolioId: 'p1', data: { name: 'Updated' } });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(portfolioApi.updatePortfolio).toHaveBeenCalledWith('p1', { name: 'Updated' });
  });
});

describe('useDeletePortfolio', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should delete portfolio', async () => {
    vi.mocked(portfolioApi.deletePortfolio).mockResolvedValue(undefined);

    const { result } = renderHook(() => useDeletePortfolio(), { wrapper: createWrapper() });

    await act(async () => {
      result.current.mutate('p1');
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(portfolioApi.deletePortfolio).toHaveBeenCalledWith('p1');
  });
});

describe('useUpdateStrategy', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should update strategy', async () => {
    const mockResponse = {
      id: 'p1',
      name: 'Conservative',
      description: null,
      riskLevel: 'low' as const,
      status: 'draft' as const,
      isPrimary: true,
      createdAt: '',
      updatedAt: '',
    };
    vi.mocked(portfolioApi.updateMyStrategy).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useUpdateStrategy(), { wrapper: createWrapper() });

    await act(async () => {
      result.current.mutate('low');
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(portfolioApi.updateMyStrategy).toHaveBeenCalledWith('low');
  });
});
