import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test/utils/render';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  clientKeys,
  useClient,
  useClients,
  useCreateClient,
  useDeleteClient,
  useUpdateClient,
} from './useClients';

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    getAll: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    getById: vi.fn().mockResolvedValue({}),
    create: vi.fn().mockResolvedValue({}),
    update: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock('../apis/clients', () => ({
  clientsApi: mockApi,
}));

function wrapper({ children }: { children: ReactNode }) {
  const qc = createTestQueryClient();
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe('clientKeys', () => {
  it('generates query keys', () => {
    expect(clientKeys.all).toEqual(['clients']);
    expect(clientKeys.lists()).toEqual(['clients', 'list']);
    expect(clientKeys.detail('1')).toEqual(['clients', 'detail', '1']);
  });
});

describe('useClients', () => {
  it('fetches clients', async () => {
    const { result } = renderHook(() => useClients(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockApi.getAll).toHaveBeenCalled();
  });
});

describe('useClient', () => {
  it('fetches single client', async () => {
    const { result } = renderHook(() => useClient('1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('mutations', () => {
  it('useCreateClient', () => {
    const { result } = renderHook(() => useCreateClient(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });

  it('useUpdateClient', () => {
    const { result } = renderHook(() => useUpdateClient(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });

  it('useDeleteClient', () => {
    const { result } = renderHook(() => useDeleteClient(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});
