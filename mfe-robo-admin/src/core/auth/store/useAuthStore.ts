import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { apiManager } from '../../api/apiManager';
import type { LoginCredentials, LoginResponse, User, UserPermission } from '../types/auth.types';

interface AuthState {
  user: User | null;
  token: string | null;
  permissions: UserPermission[];
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

interface AuthActions {
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
  restoreSession: () => Promise<void>;
  fetchPermissions: () => Promise<void>;
}

type AuthStore = AuthState & AuthActions;

interface MeResponse extends User {
  permissions?: UserPermission[];
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      // Initial state
      user: null,
      token: null,
      permissions: [],
      isAuthenticated: false,
      isLoading: false,
      error: null,

      // Login action
      login: async (credentials: LoginCredentials) => {
        set({ isLoading: true, error: null });

        try {
          const response = await apiManager.post<LoginResponse>('/v1/auth/login', credentials);

          const { token, refreshToken, user } = response;

          // Store tokens in apiManager
          apiManager.setTokens({
            accessToken: token,
            refreshToken: refreshToken,
          });

          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });

          // Fetch permissions after successful login
          await get().fetchPermissions();
        } catch (error: unknown) {
          apiManager.clearTokens();

          const errorMessage =
            (error as { response?: { data?: { message?: string } }; message?: string })?.response
              ?.data?.message ??
            (error as { message?: string })?.message ??
            'Invalid username or password';

          set({
            user: null,
            token: null,
            permissions: [],
            isAuthenticated: false,
            isLoading: false,
            error: errorMessage,
          });
          throw error;
        }
      },

      // Logout action
      logout: async () => {
        set({ isLoading: true });

        try {
          await apiManager.post('/v1/auth/logout');
        } catch (error) {
          console.error('Logout error:', error);
          // Continue logout even if API fails
        } finally {
          apiManager.clearTokens();

          set({
            user: null,
            token: null,
            permissions: [],
            isAuthenticated: false,
            isLoading: false,
            error: null,
          });
        }
      },

      // Clear error action
      clearError: () => {
        set({ error: null });
      },

      // Fetch permissions from /auth/me
      fetchPermissions: async () => {
        try {
          const meResponse = await apiManager.get<MeResponse>('/v1/auth/me');
          const permissions = meResponse.permissions ?? [];

          set({
            user: meResponse,
            permissions,
          });
        } catch (error) {
          console.error('Failed to fetch permissions:', error);
        }
      },

      // Restore session action
      restoreSession: async () => {
        const { token } = get();

        if (!token || !apiManager.isAuthenticated()) {
          set({
            isAuthenticated: false,
            isLoading: false,
          });
          return;
        }

        set({ isLoading: true });

        try {
          // Verify token and get current user with permissions from backend
          const meResponse = await apiManager.get<MeResponse>('/v1/auth/me');
          const permissions = meResponse.permissions ?? [];

          set({
            user: meResponse,
            permissions,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
        } catch (error) {
          console.error('Session restoration failed:', error);
          apiManager.clearTokens();
          set({
            user: null,
            token: null,
            permissions: [],
            isAuthenticated: false,
            isLoading: false,
            error: null,
          });
        }
      },
    }),
    {
      name: 'admin-auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        permissions: state.permissions,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
