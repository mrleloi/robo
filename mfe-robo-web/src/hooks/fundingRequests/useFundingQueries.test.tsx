import type { ReactNode } from 'react';

import * as fundingApi from '@/apis/fundingRequest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useApproveFundingRequest,
  useCreateFundingRequest,
  useFundingRequest,
  useFundingRequests,
  useRejectFundingRequest,
} from './useFundingQueries';

vi.mock('@/apis/fundingRequest');

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return Wrapper;
}

describe('useFundingRequests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch funding requests', async () => {
    const mockResponse = {
      data: [
        {
          id: 'f1',
          accountId: 'a1',
          requesterId: 'r1',
          amount: 1000,
          currency: 'SGD',
          status: 'pending_approval' as const,
          createdAt: '',
          updatedAt: '',
          createdBy: '1',
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    };
    vi.mocked(fundingApi.getFundingRequests).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useFundingRequests(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(fundingApi.getFundingRequests).toHaveBeenCalled();
    expect(result.current.data).toEqual(mockResponse);
  });
});

describe('useFundingRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch single funding request', async () => {
    const mockRequest = {
      id: 'f1',
      accountId: 'a1',
      requesterId: 'r1',
      amount: 1000,
      currency: 'SGD',
      status: 'pending_approval' as const,
      createdAt: '',
      updatedAt: '',
      createdBy: '1',
    };
    vi.mocked(fundingApi.getFundingRequestById).mockResolvedValue(mockRequest);

    const { result } = renderHook(() => useFundingRequest('f1'), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(fundingApi.getFundingRequestById).toHaveBeenCalledWith('f1');
  });
});

describe('useCreateFundingRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create funding request', async () => {
    const mockResponse = { id: 'f-new', status: 'pending_approval' as const, message: 'Created' };
    vi.mocked(fundingApi.createFundingRequest).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useCreateFundingRequest(), { wrapper: createWrapper() });

    const mockFile = new File(['test'], 'proof.pdf', { type: 'application/pdf' });

    await act(async () => {
      result.current.mutate({
        accountId: 'account-1',
        amount: 1000,
        currency: 'SGD',
        proofOfTransfer: mockFile,
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useApproveFundingRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should approve funding request', async () => {
    const mockResponse = { id: 'f1', status: 'approved' as const, message: 'Approved' };
    vi.mocked(fundingApi.approveFundingRequest).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useApproveFundingRequest(), { wrapper: createWrapper() });

    await act(async () => {
      result.current.mutate('f1');
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(fundingApi.approveFundingRequest).toHaveBeenCalledWith('f1');
  });
});

describe('useRejectFundingRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should reject funding request', async () => {
    const mockResponse = { id: 'f1', status: 'rejected' as const, message: 'Rejected' };
    vi.mocked(fundingApi.rejectFundingRequest).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useRejectFundingRequest(), { wrapper: createWrapper() });

    await act(async () => {
      result.current.mutate({ id: 'f1', rejectionReason: 'Invalid proof' });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(fundingApi.rejectFundingRequest).toHaveBeenCalledWith('f1', 'Invalid proof');
  });
});
