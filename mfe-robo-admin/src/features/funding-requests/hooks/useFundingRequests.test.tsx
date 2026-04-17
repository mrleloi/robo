import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test/utils/render';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  fundingRequestKeys,
  useApproveFundingRequest,
  useFundingRequest,
  useFundingRequests,
  useRejectFundingRequest,
} from './useFundingRequests';

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    getAll: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    getById: vi.fn().mockResolvedValue({}),
    approve: vi.fn().mockResolvedValue({}),
    reject: vi.fn().mockResolvedValue({}),
    getAttachmentUrl: vi.fn().mockResolvedValue({ url: '' }),
  },
}));

vi.mock('../apis/funding-requests', () => ({ fundingRequestsApi: mockApi }));

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
}

describe('fundingRequestKeys', () => {
  it('generates keys', () => {
    expect(fundingRequestKeys.all).toEqual(['funding-requests']);
    expect(fundingRequestKeys.detail('1')).toEqual(['funding-requests', 'detail', '1']);
  });
});

describe('useFundingRequests', () => {
  it('fetches list', async () => {
    const { result } = renderHook(() => useFundingRequests(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useFundingRequest', () => {
  it('fetches by id', async () => {
    const { result } = renderHook(() => useFundingRequest('1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('mutations', () => {
  it('useApproveFundingRequest', () => {
    const { result } = renderHook(() => useApproveFundingRequest(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
  it('useRejectFundingRequest', () => {
    const { result } = renderHook(() => useRejectFundingRequest(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});
