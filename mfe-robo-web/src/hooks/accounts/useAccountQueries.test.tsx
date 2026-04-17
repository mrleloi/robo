import type { ReactNode } from 'react';

import * as accountApi from '@/apis/account';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useMyAccounts } from './useAccountQueries';

vi.mock('@/apis/account');

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return Wrapper;
}

describe('useMyAccounts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch accounts successfully', async () => {
    const mockResponse = {
      data: [
        {
          id: 'account-1',
          name: 'Main Account',
          status: 'ACTIVE' as const,
          portfolio: { id: 'p1', name: 'Growth', riskLevel: 'MODERATE' as const },
        },
      ],
    };
    vi.mocked(accountApi.getMyAccounts).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useMyAccounts(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(accountApi.getMyAccounts).toHaveBeenCalled();
    expect(result.current.data).toEqual(mockResponse);
  });

  it('should handle error', async () => {
    vi.mocked(accountApi.getMyAccounts).mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useMyAccounts(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toEqual(new Error('Network error'));
  });
});
