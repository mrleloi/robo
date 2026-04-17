import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test/utils/render';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  holdingsKeys,
  useAccountBalance,
  useAccountHoldings,
  useAccountMovements,
  useHoldings,
} from './useHoldings';

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    getAll: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    getByAccountId: vi.fn().mockResolvedValue({ data: [] }),
    getAccountBalance: vi.fn().mockResolvedValue({}),
    getAccountMovements: vi.fn().mockResolvedValue({ data: [], total: 0 }),
  },
}));

vi.mock('../apis/holdings', () => ({ holdingsApi: mockApi }));

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
}

describe('holdingsKeys', () => {
  it('generates keys', () => {
    expect(holdingsKeys.all).toEqual(['holdings']);
    expect(holdingsKeys.detail('acc1')).toEqual(['holdings', 'detail', 'acc1']);
    expect(holdingsKeys.balance('acc1')).toEqual(['holdings', 'detail', 'acc1', 'balance']);
  });
});

describe('useHoldings', () => {
  it('fetches list', async () => {
    const { result } = renderHook(() => useHoldings(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useAccountHoldings', () => {
  it('fetches by accountId', async () => {
    const { result } = renderHook(() => useAccountHoldings('acc1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useAccountBalance', () => {
  it('fetches balance', async () => {
    const { result } = renderHook(() => useAccountBalance('acc1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useAccountMovements', () => {
  it('fetches movements', async () => {
    const { result } = renderHook(() => useAccountMovements('acc1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});
