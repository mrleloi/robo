import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test/utils/render';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  portfolioRequestKeys,
  useApprovePortfolioRequest,
  useCancelPortfolioRequest,
  useConfirmPortfolioRequest,
  usePortfolioRequest,
  usePortfolioRequests,
  useRejectPortfolioRequest,
} from './usePortfolioRequests';

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    getAll: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    getById: vi.fn().mockResolvedValue({}),
    approve: vi.fn().mockResolvedValue({}),
    reject: vi.fn().mockResolvedValue({}),
    confirm: vi.fn().mockResolvedValue({}),
    cancel: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock('../apis/portfolio-requests', () => ({ portfolioRequestsApi: mockApi }));

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
}

describe('portfolioRequestKeys', () => {
  it('generates keys', () => {
    expect(portfolioRequestKeys.all).toEqual(['portfolio-requests']);
    expect(portfolioRequestKeys.detail('1')).toEqual(['portfolio-requests', 'detail', '1']);
  });
});

describe('usePortfolioRequests', () => {
  it('fetches list', async () => {
    const { result } = renderHook(() => usePortfolioRequests(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('usePortfolioRequest', () => {
  it('fetches by id', async () => {
    const { result } = renderHook(() => usePortfolioRequest('1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('mutations', () => {
  it('useApprovePortfolioRequest', () => {
    const { result } = renderHook(() => useApprovePortfolioRequest(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
  it('useRejectPortfolioRequest', () => {
    const { result } = renderHook(() => useRejectPortfolioRequest(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
  it('useConfirmPortfolioRequest', () => {
    const { result } = renderHook(() => useConfirmPortfolioRequest(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
  it('useCancelPortfolioRequest', () => {
    const { result } = renderHook(() => useCancelPortfolioRequest(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});
