import type { ReactNode } from 'react';

import * as withdrawApi from '@/apis/withdrawRequest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useApproveWithdrawRequest,
  useCancelWithdrawRequest,
  useCreateFundWithdrawal,
  useCreateInvestmentRedemption,
  useCreateRequestCancellation,
  usePendingApprovals,
  useProcessWithdrawRequest,
  useRejectWithdrawRequest,
  useSubmitWithdrawRequest,
  useWithdrawRequest,
  useWithdrawRequests,
} from './useWithdrawQueries';

vi.mock('@/apis/withdrawRequest');

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return Wrapper;
}

describe('useWithdrawRequests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch withdraw requests', async () => {
    const mockResponse = {
      data: [
        {
          id: 'w1',
          accountId: 'a1',
          requesterId: 'r1',
          requestType: 'fund_withdrawal' as const,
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
    vi.mocked(withdrawApi.getWithdrawRequests).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useWithdrawRequests(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(withdrawApi.getWithdrawRequests).toHaveBeenCalledWith({});
  });
});

describe('usePendingApprovals', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch pending approvals', async () => {
    const mockResponse = { data: [], total: 0, page: 1, limit: 20, totalPages: 0 };
    vi.mocked(withdrawApi.getPendingApprovals).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => usePendingApprovals(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(withdrawApi.getPendingApprovals).toHaveBeenCalled();
  });
});

describe('useWithdrawRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch single withdraw request', async () => {
    const mockRequest = {
      id: 'w1',
      accountId: 'a1',
      requesterId: 'r1',
      requestType: 'fund_withdrawal' as const,
      status: 'pending_approval' as const,
      createdAt: '',
      updatedAt: '',
      createdBy: '1',
    };
    vi.mocked(withdrawApi.getWithdrawRequestById).mockResolvedValue(mockRequest);

    const { result } = renderHook(() => useWithdrawRequest('w1'), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(withdrawApi.getWithdrawRequestById).toHaveBeenCalledWith('w1');
  });

  it('should not fetch when id is null', () => {
    const { result } = renderHook(() => useWithdrawRequest(null), { wrapper: createWrapper() });

    expect(result.current.fetchStatus).toBe('idle');
  });
});

describe('useCreateFundWithdrawal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create fund withdrawal', async () => {
    const mockResponse = { id: 'w-new', status: 'draft' as const, message: 'Created' };
    vi.mocked(withdrawApi.createFundWithdrawal).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useCreateFundWithdrawal(), { wrapper: createWrapper() });

    await act(async () => {
      result.current.mutate({ accountId: 'a1', amount: 500, currency: 'SGD' });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(withdrawApi.createFundWithdrawal).toHaveBeenCalledWith({
      accountId: 'a1',
      amount: 500,
      currency: 'SGD',
    });
  });
});

describe('useCreateRequestCancellation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create request cancellation', async () => {
    const mockResponse = { id: 'c-new', status: 'draft' as const, message: 'Created' };
    vi.mocked(withdrawApi.createRequestCancellation).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useCreateRequestCancellation(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      result.current.mutate({ accountId: 'a1', originalRequestId: 'orig-1' });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useCreateInvestmentRedemption', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create investment redemption', async () => {
    const mockResponse = { id: 'r-new', status: 'draft' as const, message: 'Created' };
    vi.mocked(withdrawApi.createInvestmentRedemption).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useCreateInvestmentRedemption(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      result.current.mutate({ accountId: 'a1', redemptionType: 'full', settlementCurrency: 'SGD' });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useSubmitWithdrawRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should submit withdraw request', async () => {
    const mockResponse = { id: 'w1', status: 'pending_approval' as const, message: 'Submitted' };
    vi.mocked(withdrawApi.submitWithdrawRequest).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useSubmitWithdrawRequest(), { wrapper: createWrapper() });

    await act(async () => {
      result.current.mutate('w1');
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(withdrawApi.submitWithdrawRequest).toHaveBeenCalledWith('w1');
  });
});

describe('useApproveWithdrawRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should approve withdraw request', async () => {
    const mockResponse = { id: 'w1', status: 'approved' as const, message: 'Approved' };
    vi.mocked(withdrawApi.approveWithdrawRequest).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useApproveWithdrawRequest(), { wrapper: createWrapper() });

    await act(async () => {
      result.current.mutate({ id: 'w1' });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(withdrawApi.approveWithdrawRequest).toHaveBeenCalledWith('w1', undefined);
  });
});

describe('useRejectWithdrawRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should reject withdraw request', async () => {
    const mockResponse = { id: 'w1', status: 'rejected' as const, message: 'Rejected' };
    vi.mocked(withdrawApi.rejectWithdrawRequest).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useRejectWithdrawRequest(), { wrapper: createWrapper() });

    await act(async () => {
      result.current.mutate({ id: 'w1', data: { rejectionReason: 'Invalid' } });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(withdrawApi.rejectWithdrawRequest).toHaveBeenCalledWith('w1', {
      rejectionReason: 'Invalid',
    });
  });
});

describe('useCancelWithdrawRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should cancel withdraw request', async () => {
    const mockResponse = { id: 'w1', status: 'cancelled' as const, message: 'Cancelled' };
    vi.mocked(withdrawApi.cancelWithdrawRequest).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useCancelWithdrawRequest(), { wrapper: createWrapper() });

    await act(async () => {
      result.current.mutate('w1');
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(withdrawApi.cancelWithdrawRequest).toHaveBeenCalledWith('w1');
  });
});

describe('useProcessWithdrawRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should process withdraw request', async () => {
    const mockResponse = { id: 'w1', status: 'completed' as const, message: 'Processed' };
    vi.mocked(withdrawApi.processWithdrawRequest).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useProcessWithdrawRequest(), { wrapper: createWrapper() });

    await act(async () => {
      result.current.mutate('w1');
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(withdrawApi.processWithdrawRequest).toHaveBeenCalledWith('w1');
  });
});
