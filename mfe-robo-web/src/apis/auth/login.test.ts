import { apiManager } from '@/managers/apiManager';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getCurrentUser, isAuthenticated, login, logout, refreshToken } from './login';

const TEST_CREDENTIALS = { username: 'test', password: 'test123' }; // NOSONAR - mock test credentials
const INVALID_CREDENTIALS = { username: 'wrong', password: 'wrong123' }; // NOSONAR - mock test credentials

vi.mock('@/managers/apiManager', () => ({
  apiManager: {
    post: vi.fn(),
    get: vi.fn(),
    setTokens: vi.fn(),
    clearTokens: vi.fn(),
    isAuthenticated: vi.fn(),
  },
}));

describe('Auth API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(localStorage.getItem).mockReturnValue(null);
  });

  describe('login', () => {
    it('should call apiManager.post with correct credentials and store tokens', async () => {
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
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await login(TEST_CREDENTIALS);

      expect(apiManager.post).toHaveBeenCalledWith('/v1/auth/login', TEST_CREDENTIALS);
      expect(apiManager.setTokens).toHaveBeenCalledWith({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error on failed login', async () => {
      vi.mocked(apiManager.post).mockRejectedValue(new Error('Invalid credentials'));

      await expect(login(INVALID_CREDENTIALS)).rejects.toThrow('Invalid credentials');
    });
  });

  describe('getCurrentUser', () => {
    it('should fetch current user', async () => {
      const mockUser = {
        id: '1',
        username: 'test',
        roleId: 'ROLE-00000001',
        role: 'user',
        firstName: 'Test',
        lastName: 'User',
        companyId: 'company-1',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };
      vi.mocked(apiManager.get).mockResolvedValue(mockUser);

      const result = await getCurrentUser();

      expect(apiManager.get).toHaveBeenCalledWith('/v1/auth/me');
      expect(result).toEqual(mockUser);
    });

    it('should throw error when API fails', async () => {
      const mockError = new Error('Unauthorized');
      vi.mocked(apiManager.get).mockRejectedValue(mockError);
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(getCurrentUser()).rejects.toThrow('Unauthorized');
      expect(consoleSpy).toHaveBeenCalledWith('Get current user failed:', mockError);
      consoleSpy.mockRestore();
    });
  });

  describe('logout', () => {
    it('should call logout endpoint and clear tokens', async () => {
      vi.mocked(apiManager.post).mockResolvedValue({ message: 'Logged out' });

      await logout();

      expect(apiManager.post).toHaveBeenCalledWith('/v1/auth/logout');
      expect(apiManager.clearTokens).toHaveBeenCalled();
    });

    it('should clear tokens even if logout request fails', async () => {
      vi.mocked(apiManager.post).mockRejectedValue(new Error('Network error'));

      await logout();

      expect(apiManager.clearTokens).toHaveBeenCalled();
    });
  });

  describe('refreshToken', () => {
    it('should refresh token using refresh token from localStorage', async () => {
      vi.mocked(localStorage.getItem).mockReturnValue('current-refresh-token');
      const mockResponse = {
        token: 'new-access-token',
        refreshToken: 'new-refresh-token',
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
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await refreshToken();

      expect(apiManager.post).toHaveBeenCalledWith(
        '/v1/auth/refresh',
        {},
        {
          headers: { Authorization: 'Bearer current-refresh-token' },
        },
      );
      expect(apiManager.setTokens).toHaveBeenCalledWith({
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error if no refresh token available', async () => {
      vi.mocked(localStorage.getItem).mockReturnValue(null);

      await expect(refreshToken()).rejects.toThrow('No refresh token available');
    });
  });

  describe('isAuthenticated', () => {
    it('should return true when authenticated', () => {
      vi.mocked(apiManager.isAuthenticated).mockReturnValue(true);

      expect(isAuthenticated()).toBe(true);
    });

    it('should return false when not authenticated', () => {
      vi.mocked(apiManager.isAuthenticated).mockReturnValue(false);

      expect(isAuthenticated()).toBe(false);
    });
  });
});
