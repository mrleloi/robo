import { getCurrentUser, login, logout as logoutApi, type LoginRequest } from '@/apis/auth/login';
import { ssoLogout } from '@/apis/auth/sso';
import { apiManager } from '@/managers/apiManager';
import { useClientStore } from '@/store/useClientStore';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { AuthState, User } from '@/types/auth';

import { getLogoutUrl } from '@/config/keycloak';

interface AuthStore extends AuthState {
  // Actions
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  setAuthState: (authData: {
    user: User;
    token: string;
    refreshToken: string;
    tokenExpires: number;
    isAuthenticated: boolean;
  }) => void;
  clearError: () => void;
  restoreSession: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      refreshToken: null,
      tokenExpires: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (credentials: LoginRequest) => {
        set({ isLoading: true, error: null });

        try {
          const data = await login(credentials);

          set({
            user: data.user,
            token: data.token,
            refreshToken: data.refreshToken,
            tokenExpires: data.tokenExpires,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
        } catch (error: unknown) {
          const errorMessage =
            (error as { response?: { data?: { message?: string } }; message?: string })?.response
              ?.data?.message ??
            (error as { message?: string })?.message ??
            'Invalid username or password';

          set({
            user: null,
            token: null,
            refreshToken: null,
            tokenExpires: null,
            isAuthenticated: false,
            isLoading: false,
            error: errorMessage,
          });
          throw error;
        }
      },

      // Set auth state directly (used by SSO callback)
      setAuthState: (authData) => {
        set({ ...authData, isLoading: false, error: null });
      },

      // Logout action
      logout: async () => {
        const idTokenHint = sessionStorage.getItem('sso_id_token_hint');

        set({ isLoading: true });

        try {
          if (idTokenHint) {
            await ssoLogout(idTokenHint);
          } else {
            await logoutApi();
          }
        } catch (error) {
          console.error('Logout error:', error);
        } finally {
          sessionStorage.removeItem('sso_id_token_hint');
          apiManager.clearTokens();
          useClientStore.getState().clear();
          set({
            user: null,
            token: null,
            refreshToken: null,
            tokenExpires: null,
            isAuthenticated: false,
            isLoading: false,
            error: null,
          });
        }

        if (idTokenHint) {
          const logoutUrl = getLogoutUrl(idTokenHint, `${window.location.origin}/login`);
          window.location.href = logoutUrl;
        }
      },

      // Clear error action
      clearError: () => {
        set({ error: null });
      },

      // Restore session action
      restoreSession: async () => {
        const { token } = get();

        if (!token) {
          return;
        }

        set({ isLoading: true });

        try {
          const user = await getCurrentUser();

          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
        } catch (error) {
          // Token is invalid, clear session
          console.error('Session restoration failed:', error);
          set({
            user: null,
            token: null,
            refreshToken: null,
            tokenExpires: null,
            isAuthenticated: false,
            isLoading: false,
            error: null,
          });
        }
      },
    }),
    {
      name: 'portal-auth-storage',
      storage: createJSONStorage(() => localStorage),
      // Only persist user, token, refreshToken, tokenExpires and isAuthenticated
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
        tokenExpires: state.tokenExpires,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
