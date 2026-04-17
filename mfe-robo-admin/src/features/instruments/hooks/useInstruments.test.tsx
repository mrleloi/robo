import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test/utils/render';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  instrumentKeys,
  useCreateInstrument,
  useDeleteInstrument,
  useImportInstruments,
  useInstrument,
  useInstruments,
  usePriceHistory,
  useUpdateInstrument,
} from './useInstruments';

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    getAll: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    getById: vi.fn().mockResolvedValue({}),
    create: vi.fn().mockResolvedValue({}),
    update: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
    getPriceHistory: vi.fn().mockResolvedValue({ data: [] }),
    bulkImport: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock('../apis/instruments', () => ({
  instrumentsApi: mockApi,
}));

function wrapper({ children }: { children: ReactNode }) {
  const qc = createTestQueryClient();
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe('instrumentKeys', () => {
  it('generates query keys', () => {
    expect(instrumentKeys.all).toEqual(['instruments']);
    expect(instrumentKeys.lists()).toEqual(['instruments', 'list']);
    expect(instrumentKeys.detail('1')).toEqual(['instruments', 'detail', '1']);
    expect(instrumentKeys.prices('1')).toEqual(['instruments', 'detail', '1', 'prices']);
  });
});

describe('useInstruments', () => {
  it('fetches instruments', async () => {
    const { result } = renderHook(() => useInstruments(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockApi.getAll).toHaveBeenCalled();
  });
});

describe('useInstrument', () => {
  it('fetches single instrument', async () => {
    const { result } = renderHook(() => useInstrument('1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('usePriceHistory', () => {
  it('fetches price history', async () => {
    const { result } = renderHook(() => usePriceHistory('1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('mutations', () => {
  it('useCreateInstrument returns mutation', () => {
    const { result } = renderHook(() => useCreateInstrument(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });

  it('useUpdateInstrument returns mutation', () => {
    const { result } = renderHook(() => useUpdateInstrument(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });

  it('useDeleteInstrument returns mutation', () => {
    const { result } = renderHook(() => useDeleteInstrument(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });

  it('useImportInstruments returns mutation', () => {
    const { result } = renderHook(() => useImportInstruments(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});
