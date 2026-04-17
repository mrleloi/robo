import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test/utils/render';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  useApproveWithdrawalRequest,
  useProcessWithdrawalRequest,
  useRejectWithdrawalRequest,
  useSubmitWithdrawalRequest,
  useWithdrawalRequest,
  useWithdrawalRequests,
  withdrawalRequestKeys,
} from './useWithdrawalRequests';

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    getAll: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    getById: vi.fn().mockResolvedValue({}),
    submit: vi.fn().mockResolvedValue({}),
    approve: vi.fn().mockResolvedValue({}),
    reject: vi.fn().mockResolvedValue({}),
    process: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock('../apis/withdrawal-requests', () => ({ withdrawalRequestsApi: mockApi }));

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
}

describe('withdrawalRequestKeys', () => {
  it('generates keys', () => {
    expect(withdrawalRequestKeys.all).toEqual(['withdrawal-requests']);
    expect(withdrawalRequestKeys.detail('1')).toEqual(['withdrawal-requests', 'detail', '1']);
  });
});

describe('useWithdrawalRequests', () => {
  it('fetches list', async () => {
    const { result } = renderHook(() => useWithdrawalRequests(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useWithdrawalRequest', () => {
  it('fetches by id', async () => {
    const { result } = renderHook(() => useWithdrawalRequest('1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('mutations', () => {
  it('useSubmitWithdrawalRequest', () => {
    const { result } = renderHook(() => useSubmitWithdrawalRequest(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
  it('useApproveWithdrawalRequest', () => {
    const { result } = renderHook(() => useApproveWithdrawalRequest(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
  it('useRejectWithdrawalRequest', () => {
    const { result } = renderHook(() => useRejectWithdrawalRequest(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
  it('useProcessWithdrawalRequest', () => {
    const { result } = renderHook(() => useProcessWithdrawalRequest(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});
