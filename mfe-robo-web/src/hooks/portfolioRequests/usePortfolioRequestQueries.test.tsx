import type { ReactNode } from 'react';

import * as portfolioRequestApi from '@/apis/portfolioRequest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useCancelPortfolioRequest,
  useConfirmPortfolioRequest,
  useDeclinePortfolioRequest,
  useMyPortfolioRequests,
  usePendingConfirmations,
  usePortfolioRequest,
} from './usePortfolioRequestQueries';

vi.mock('@/apis/portfolioRequest');

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return Wrapper;
}

describe('useMyPortfolioRequests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch portfolio requests', async () => {
    const mockResponse = {
      data: [{ id: 'pr-1', accountId: 'acc-1', status: 'PENDING' }],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    };
    vi.mocked(portfolioRequestApi.getMyPortfolioRequests).mockResolvedValue(mockResponse as never);

    const { result } = renderHook(() => useMyPortfolioRequests(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(portfolioRequestApi.getMyPortfolioRequests).toHaveBeenCalledWith(undefined);
  });

  it('should fetch portfolio requests with params', async () => {
    const mockResponse = { data: [], total: 0, page: 1, limit: 20, totalPages: 0 };
    vi.mocked(portfolioRequestApi.getMyPortfolioRequests).mockResolvedValue(mockResponse as never);

    const params = { accountId: 'acc-1', page: 2 };
    const { result } = renderHook(() => useMyPortfolioRequests(params), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(portfolioRequestApi.getMyPortfolioRequests).toHaveBeenCalledWith(params);
  });
});

describe('usePendingConfirmations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch pending confirmations', async () => {
    const mockResponse = { data: [], total: 0, page: 1, limit: 20, totalPages: 0 };
    vi.mocked(portfolioRequestApi.getPendingConfirmations).mockResolvedValue(mockResponse as never);

    const { result } = renderHook(() => usePendingConfirmations(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(portfolioRequestApi.getPendingConfirmations).toHaveBeenCalled();
  });
});

describe('usePortfolioRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch single portfolio request', async () => {
    const mockRequest = { id: 'pr-1', accountId: 'acc-1', status: 'PENDING' };
    vi.mocked(portfolioRequestApi.getPortfolioRequestById).mockResolvedValue(mockRequest as never);

    const { result } = renderHook(() => usePortfolioRequest('pr-1'), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(portfolioRequestApi.getPortfolioRequestById).toHaveBeenCalledWith('pr-1');
  });

  it('should not fetch when id is empty', () => {
    const { result } = renderHook(() => usePortfolioRequest(''), { wrapper: createWrapper() });

    expect(result.current.fetchStatus).toBe('idle');
  });
});

describe('useConfirmPortfolioRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should confirm portfolio request', async () => {
    const mockResponse = { id: 'pr-1', status: 'CONFIRMED' };
    vi.mocked(portfolioRequestApi.confirmPortfolioRequest).mockResolvedValue(mockResponse as never);

    const { result } = renderHook(() => useConfirmPortfolioRequest(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      result.current.mutate('pr-1');
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(portfolioRequestApi.confirmPortfolioRequest).toHaveBeenCalledWith('pr-1');
  });
});

describe('useCancelPortfolioRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should cancel portfolio request', async () => {
    const mockResponse = { id: 'pr-1', status: 'CANCELLED' };
    vi.mocked(portfolioRequestApi.cancelPortfolioRequest).mockResolvedValue(mockResponse as never);

    const { result } = renderHook(() => useCancelPortfolioRequest(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      result.current.mutate({ id: 'pr-1', reason: 'Changed mind' });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(portfolioRequestApi.cancelPortfolioRequest).toHaveBeenCalledWith('pr-1', 'Changed mind');
  });
});

describe('useDeclinePortfolioRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should decline portfolio request', async () => {
    const mockResponse = { id: 'pr-1', status: 'DECLINED' };
    vi.mocked(portfolioRequestApi.declinePortfolioRequest).mockResolvedValue(mockResponse as never);

    const { result } = renderHook(() => useDeclinePortfolioRequest(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      result.current.mutate({ id: 'pr-1', reason: 'Not suitable' });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(portfolioRequestApi.declinePortfolioRequest).toHaveBeenCalledWith(
      'pr-1',
      'Not suitable',
    );
  });
});
