import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test/utils/render';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  importKeys,
  useCreateImportBatch,
  useImportBatch,
  useImportBatchDetails,
  useImportBatches,
} from './useImport';

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    getBatches: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    getBatchById: vi.fn().mockResolvedValue({}),
    getBatchDetails: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    createBatch: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock('../apis/import', () => ({ importApi: mockApi }));

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
}

describe('importKeys', () => {
  it('generates keys', () => {
    expect(importKeys.all).toEqual(['import']);
    expect(importKeys.detail('1')).toEqual(['import', 'detail', '1']);
  });
});

describe('useImportBatches', () => {
  it('fetches list', async () => {
    const { result } = renderHook(() => useImportBatches(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useImportBatch', () => {
  it('fetches by id', async () => {
    const { result } = renderHook(() => useImportBatch('1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useImportBatchDetails', () => {
  it('fetches details', async () => {
    const { result } = renderHook(() => useImportBatchDetails('1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('mutations', () => {
  it('useCreateImportBatch', () => {
    const { result } = renderHook(() => useCreateImportBatch(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});
