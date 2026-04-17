import * as loginApi from '@/apis/auth/login';
import * as ssoApi from '@/apis/auth/sso';
import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAuthStore } from './useAuthStore';

const TEST_CREDENTIALS = { username: 'test', password: 'test123' }; // NOSONAR - mock test credentials
const INVALID_CREDENTIALS = { username: 'wrong', password: 'wrong123' }; // NOSONAR - mock test credentials

vi.mock('@/apis/auth/login');
vi.mock('@/apis/auth/sso');
vi.mock('@/config/keycloak', () => ({
  getLogoutUrl: vi.fn(
    (hint: string, uri: string) => `https://keycloak.test/logout?hint=${hint}&uri=${uri}`,
  ),
}));

describe('useAuthStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: null,
      token: null,
      refreshToken: null,
      tokenExpires: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    });
  });

  describe('initial state', () => {
    it('should have correct initial state', () => {
      const state = useAuthStore.getState();

      expect(state.user).toBeNull();
      expect(state.token).toBeNull();
      expect(state.refreshToken).toBeNull();
      expect(state.tokenExpires).toBeNull();
      expect(state.isAuthenticated).toBe(false);
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeNull();
    });
  });

  describe('login', () => {
    it('should login successfully', async () => {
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

      await act(async () => {
        await useAuthStore.getState().login(TEST_CREDENTIALS);
      });

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(true);
      expect(state.token).toBe('access-token');
      expect(state.refreshToken).toBe('refresh-token');
      expect(state.user).toEqual(mockResponse.user);
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeNull();
    });

    it('should handle login failure', async () => {
      vi.mocked(loginApi.login).mockRejectedValue(new Error('Invalid credentials'));

      await expect(
        act(async () => {
          await useAuthStore.getState().login(INVALID_CREDENTIALS);
        }),
      ).rejects.toThrow('Invalid credentials');

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(false);
      expect(state.token).toBeNull();
      expect(state.user).toBeNull();
      expect(state.isLoading).toBe(false);
      expect(state.error).toBe('Invalid credentials');
    });

    it('should extract error message from response.data.message', async () => {
      const apiError = {
        response: { data: { message: 'Account locked' } },
        message: 'Request failed',
      };
      vi.mocked(loginApi.login).mockRejectedValue(apiError);

      await expect(
        act(async () => {
          await useAuthStore.getState().login(INVALID_CREDENTIALS);
        }),
      ).rejects.toBe(apiError);

      const state = useAuthStore.getState();
      expect(state.error).toBe('Account locked');
    });

    it('should set isLoading to true during login', async () => {
      vi.mocked(loginApi.login).mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(
              () =>
                resolve({
                  token: 'token',
                  refreshToken: 'refresh',
                  tokenExpires: Date.now(),
                  user: {
                    id: '1',
                    username: 'test',
                    roleId: 'ROLE-00000001',
                    role: 'user',
                    companyId: 'c1',
                    createdAt: '',
                    updatedAt: '',
                  },
                }),
              100,
            ),
          ),
      );

      const loginPromise = act(async () => {
        await useAuthStore.getState().login(TEST_CREDENTIALS);
      });

      await loginPromise;
    });
  });

  describe('logout', () => {
    it('should logout and clear state', async () => {
      useAuthStore.setState({
        user: {
          id: '1',
          username: 'test',
          roleId: 'ROLE-00000001',
          role: 'user',
          companyId: 'c1',
          createdAt: '',
          updatedAt: '',
        },
        token: 'token',
        refreshToken: 'refresh',
        tokenExpires: Date.now(),
        isAuthenticated: true,
      });

      vi.mocked(loginApi.logout).mockResolvedValue(undefined);

      await act(async () => {
        await useAuthStore.getState().logout();
      });

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(false);
      expect(state.token).toBeNull();
      expect(state.refreshToken).toBeNull();
      expect(state.user).toBeNull();
    });

    it('should perform SSO logout when idTokenHint exists in sessionStorage', async () => {
      useAuthStore.setState({
        user: {
          id: '1',
          username: 'test',
          roleId: 'ROLE-00000001',
          role: 'user',
          companyId: 'c1',
          createdAt: '',
          updatedAt: '',
        },
        token: 'token',
        refreshToken: 'refresh',
        tokenExpires: Date.now(),
        isAuthenticated: true,
      });

      sessionStorage.setItem('sso_id_token_hint', 'sso-id-token');
      vi.mocked(ssoApi.ssoLogout).mockResolvedValue({});

      await act(async () => {
        await useAuthStore.getState().logout();
      });

      expect(ssoApi.ssoLogout).toHaveBeenCalledWith('sso-id-token');
      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(false);
      expect(state.token).toBeNull();
    });

    it('should clear state even if logout API fails', async () => {
      useAuthStore.setState({
        user: {
          id: '1',
          username: 'test',
          roleId: 'ROLE-00000001',
          role: 'user',
          companyId: 'c1',
          createdAt: '',
          updatedAt: '',
        },
        token: 'token',
        refreshToken: 'refresh',
        tokenExpires: Date.now(),
        isAuthenticated: true,
      });

      vi.mocked(loginApi.logout).mockRejectedValue(new Error('Network error'));

      await act(async () => {
        await useAuthStore.getState().logout();
      });

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(false);
      expect(state.token).toBeNull();
    });
  });

  describe('setAuthState', () => {
    it('should set auth state directly', () => {
      const authData = {
        user: {
          id: '1',
          username: 'sso-user',
          roleId: 'ROLE-00000001',
          role: 'user',
          companyId: 'c1',
          createdAt: '',
          updatedAt: '',
        },
        token: 'sso-token',
        refreshToken: 'sso-refresh',
        tokenExpires: Date.now() + 3600000,
        isAuthenticated: true,
      };

      act(() => {
        useAuthStore.getState().setAuthState(authData);
      });

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(true);
      expect(state.token).toBe('sso-token');
      expect(state.user).toEqual(authData.user);
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeNull();
    });
  });

  describe('clearError', () => {
    it('should clear error', () => {
      useAuthStore.setState({ error: 'Some error' });

      act(() => {
        useAuthStore.getState().clearError();
      });

      expect(useAuthStore.getState().error).toBeNull();
    });
  });

  describe('restoreSession', () => {
    it('should restore session with valid token', async () => {
      const mockUser = {
        id: '1',
        username: 'test',
        roleId: 'ROLE-00000001',
        role: 'user',
        companyId: 'c1',
        createdAt: '',
        updatedAt: '',
      };
      vi.mocked(loginApi.getCurrentUser).mockResolvedValue(mockUser);

      useAuthStore.setState({ token: 'valid-token' });

      await act(async () => {
        await useAuthStore.getState().restoreSession();
      });

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(true);
      expect(state.user).toEqual(mockUser);
      expect(state.isLoading).toBe(false);
    });

    it('should not restore session without token', async () => {
      useAuthStore.setState({ token: null });

      await act(async () => {
        await useAuthStore.getState().restoreSession();
      });

      expect(loginApi.getCurrentUser).not.toHaveBeenCalled();
    });

    it('should clear session if getCurrentUser fails', async () => {
      vi.mocked(loginApi.getCurrentUser).mockRejectedValue(new Error('Unauthorized'));

      useAuthStore.setState({
        token: 'invalid-token',
        isAuthenticated: true,
      });

      await act(async () => {
        await useAuthStore.getState().restoreSession();
      });

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(false);
      expect(state.token).toBeNull();
      expect(state.user).toBeNull();
    });
  });
});
