import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test/utils/render';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  accountGroupKeys,
  useAccountGroup,
  useAccountGroupMembers,
  useAccountGroups,
  useCreateAccountGroup,
  useDeleteAccountGroup,
  useUpdateAccountGroup,
} from './useAccountGroups';

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    getAll: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    getById: vi.fn().mockResolvedValue({}),
    create: vi.fn().mockResolvedValue({}),
    update: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
    getMembers: vi.fn().mockResolvedValue({ data: [] }),
  },
}));

vi.mock('../apis/account-groups', () => ({ accountGroupsApi: mockApi }));

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
}

describe('accountGroupKeys', () => {
  it('generates keys', () => {
    expect(accountGroupKeys.all).toEqual(['account-groups']);
    expect(accountGroupKeys.detail('1')).toEqual(['account-groups', 'detail', '1']);
    expect(accountGroupKeys.members('1')).toEqual(['account-groups', 'detail', '1', 'members']);
  });
});

describe('useAccountGroups', () => {
  it('fetches list', async () => {
    const { result } = renderHook(() => useAccountGroups(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useAccountGroup', () => {
  it('fetches by id', async () => {
    const { result } = renderHook(() => useAccountGroup('1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useAccountGroupMembers', () => {
  it('fetches members', async () => {
    const { result } = renderHook(() => useAccountGroupMembers('1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('mutations', () => {
  it('useCreateAccountGroup', () => {
    const { result } = renderHook(() => useCreateAccountGroup(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
  it('useUpdateAccountGroup', () => {
    const { result } = renderHook(() => useUpdateAccountGroup(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
  it('useDeleteAccountGroup', () => {
    const { result } = renderHook(() => useDeleteAccountGroup(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});
