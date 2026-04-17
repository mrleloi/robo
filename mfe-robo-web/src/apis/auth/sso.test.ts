import { apiManager } from '@/managers/apiManager';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ssoCallback, ssoLogout } from './sso';

vi.mock('@/managers/apiManager', () => ({
  apiManager: {
    post: vi.fn(),
    setTokens: vi.fn(),
  },
}));

describe('SSO API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('ssoCallback', () => {
    const mockParams = {
      code: 'auth-code',
      codeVerifier: 'verifier-123',
      redirectUri: 'http://localhost/callback',
    };

    it('should exchange code for tokens and store them', async () => {
      const mockResponse = {
        token: 'access-token',
        refreshToken: 'refresh-token',
        tokenExpires: Date.now() + 3600000,
        user: {
          id: '1',
          username: 'sso-user',
          roleId: 'ROLE-00000001',
          role: 'user',
          companyId: 'c1',
          createdAt: '',
          updatedAt: '',
        },
      };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await ssoCallback(
        mockParams.code,
        mockParams.codeVerifier,
        mockParams.redirectUri,
      );

      expect(apiManager.post).toHaveBeenCalledWith('/v1/auth/sso/callback', {
        code: mockParams.code,
        codeVerifier: mockParams.codeVerifier,
        redirectUri: mockParams.redirectUri,
      });
      expect(apiManager.setTokens).toHaveBeenCalledWith({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error on callback failure', async () => {
      vi.mocked(apiManager.post).mockRejectedValue(new Error('SSO callback failed'));
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(
        ssoCallback(mockParams.code, mockParams.codeVerifier, mockParams.redirectUri),
      ).rejects.toThrow('SSO callback failed');

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe('ssoLogout', () => {
    it('should call SSO logout endpoint with idTokenHint', async () => {
      const mockResponse = { logoutUrl: 'https://keycloak.example.com/logout' };
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await ssoLogout('id-token-hint-123');

      expect(apiManager.post).toHaveBeenCalledWith('/v1/auth/sso/logout', {
        idTokenHint: 'id-token-hint-123',
      });
      expect(result).toEqual(mockResponse);
    });

    it('should call SSO logout without idTokenHint', async () => {
      const mockResponse = {};
      vi.mocked(apiManager.post).mockResolvedValue(mockResponse);

      const result = await ssoLogout();

      expect(apiManager.post).toHaveBeenCalledWith('/v1/auth/sso/logout', {
        idTokenHint: undefined,
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error on logout failure', async () => {
      vi.mocked(apiManager.post).mockRejectedValue(new Error('SSO logout failed'));
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(ssoLogout('token')).rejects.toThrow('SSO logout failed');

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });
});
