import { withApiLog } from '@/utils/apiLogger';

import type { User } from '@/types/auth';

import { apiManager } from '../../managers/apiManager';

export interface SsoCallbackResponse {
  token: string;
  refreshToken: string;
  tokenExpires: number;
  user: User;
  idTokenHint?: string;
}

/**
 * Exchange authorization code for tokens via backend SSO callback
 */
export const ssoCallback = async (
  code: string,
  codeVerifier: string,
  redirectUri: string,
): Promise<SsoCallbackResponse> =>
  withApiLog('SSO callback', async () => {
    const response = await apiManager.post<SsoCallbackResponse>('/v1/auth/sso/callback', {
      code,
      codeVerifier,
      redirectUri,
    });

    apiManager.setTokens({
      accessToken: response.token,
      refreshToken: response.refreshToken,
    });

    return response;
  });

/**
 * Logout via SSO and get Keycloak logout URL
 */
export const ssoLogout = async (idTokenHint?: string): Promise<{ logoutUrl?: string }> =>
  withApiLog('SSO logout', () =>
    apiManager.post<{ logoutUrl?: string }>('/v1/auth/sso/logout', { idTokenHint }),
  );
