import { withApiLog } from '@/utils/apiLogger';

import type { User } from '@/types/auth';

import { apiManager } from '../../managers/apiManager';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  tokenExpires: number;
  user: User;
}

/**
 * Login user with username and password
 */
export const login = async (credentials: LoginRequest): Promise<LoginResponse> =>
  withApiLog('Login', async () => {
    const response = await apiManager.post<LoginResponse>('/v1/auth/login', credentials);

    apiManager.setTokens({
      accessToken: response.token,
      refreshToken: response.refreshToken,
    });

    return response;
  });

/**
 * Get current authenticated user
 */
export const getCurrentUser = async (): Promise<User> =>
  withApiLog('Get current user', () => apiManager.get<User>('/v1/auth/me'));

/**
 * Refresh access token
 * Note: Backend expects refresh token via Bearer header, not in request body
 */
export const refreshToken = async (): Promise<LoginResponse> =>
  withApiLog('Refresh token', async () => {
    const currentRefreshToken = localStorage.getItem('portal-refreshToken');
    if (!currentRefreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await apiManager.post<LoginResponse>(
      '/v1/auth/refresh',
      {},
      {
        headers: {
          Authorization: `Bearer ${currentRefreshToken}`,
        },
      },
    );

    apiManager.setTokens({
      accessToken: response.token,
      refreshToken: response.refreshToken,
    });

    return response;
  });

/**
 * Logout user and clear tokens
 */
export const logout = async (): Promise<void> => {
  try {
    await apiManager.post('/v1/auth/logout');
  } catch (error) {
    console.error('Logout failed:', error);
  } finally {
    // Always clear tokens, even if logout request fails
    apiManager.clearTokens();
  }
};

/**
 * Check if user is authenticated
 */
export const isAuthenticated = (): boolean => {
  return apiManager.isAuthenticated();
};
