import type { ReactNode } from 'react';

import * as loginApi from '@/apis/auth/login';
import { apiManager } from '@/managers/apiManager';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLogin } from './useLogin';

vi.mock('@/apis/auth/login');
vi.mock('@/managers/apiManager', () => ({
  apiManager: {
    setTokens: vi.fn(),
  },
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return Wrapper;
}

describe('useLogin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should login successfully and set tokens', async () => {
    const mockResponse = {
      token: 'access-token',
      refreshToken: 'refresh-token',
      tokenExpires: Date.now() + 3600000,
      user: {
        id: '1',
        username: 'test',
        roleId: 'ROLE-00000001',
        role: 'user',
        companyId: 'c1',
        createdAt: '',
        updatedAt: '',
      },
    };
    vi.mocked(loginApi.login).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useLogin(), { wrapper: createWrapper() });

    result.current.mutate({ username: 'test', password: 'password' }); // NOSONAR - mock test credentials

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(loginApi.login).toHaveBeenCalledWith({ username: 'test', password: 'password' }); // NOSONAR - mock test credentials
    expect(apiManager.setTokens).toHaveBeenCalledWith({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
  });

  it('should handle login error', async () => {
    vi.mocked(loginApi.login).mockRejectedValue(new Error('Invalid credentials'));

    const { result } = renderHook(() => useLogin(), { wrapper: createWrapper() });

    result.current.mutate({ username: 'wrong', password: 'wrong' }); // NOSONAR - mock test credentials

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toEqual(new Error('Invalid credentials'));
  });
});
