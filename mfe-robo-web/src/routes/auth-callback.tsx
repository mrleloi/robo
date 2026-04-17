import { useEffect, useRef } from 'react';

import { ssoCallback } from '@/apis/auth/sso';
import { ROUTES } from '@/constants/routes';
import { useAuthStore } from '@/store/useAuthStore';
import { getAndClearCodeVerifier, verifyAndGetState } from '@/utils/pkce';
import { useNavigate, useSearchParams } from 'react-router';

const ID_TOKEN_HINT_KEY = 'sso_id_token_hint';

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    const handleCallback = async () => {
      const code = searchParams.get('code');
      const stateParam = searchParams.get('state');
      const error = searchParams.get('error');

      // Keycloak returned an error
      if (error) {
        console.error('SSO error:', error, searchParams.get('error_description'));
        navigate(ROUTES.LOGIN, { replace: true, state: { error: 'SSO authentication failed' } });
        return;
      }

      if (!code || !stateParam) {
        navigate(ROUTES.LOGIN, { replace: true, state: { error: 'Missing authorization code' } });
        return;
      }

      // Verify state nonce (CSRF protection)
      const stateData = verifyAndGetState(stateParam);
      if (!stateData) {
        navigate(ROUTES.LOGIN, { replace: true, state: { error: 'Invalid state parameter' } });
        return;
      }

      // Retrieve and clear code verifier from sessionStorage
      const codeVerifier = getAndClearCodeVerifier();
      if (!codeVerifier) {
        navigate(ROUTES.LOGIN, {
          replace: true,
          state: { error: 'Missing PKCE code verifier' },
        });
        return;
      }

      try {
        const redirectUri = `${window.location.origin}${ROUTES.AUTH_CALLBACK}`;
        const data = await ssoCallback(code, codeVerifier, redirectUri);

        // Store idTokenHint for logout
        if (data.idTokenHint) {
          sessionStorage.setItem(ID_TOKEN_HINT_KEY, data.idTokenHint);
        }

        // Update auth store
        useAuthStore.setState({
          user: data.user,
          token: data.token,
          refreshToken: data.refreshToken,
          tokenExpires: data.tokenExpires,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });

        // Redirect to original path or dashboard
        const targetPath = stateData.path || ROUTES.ACCOUNT.DASHBOARD;
        navigate(targetPath, { replace: true });
      } catch (err) {
        console.error('SSO callback failed:', err);
        navigate(ROUTES.LOGIN, {
          replace: true,
          state: { error: 'Authentication failed. Please try again.' },
        });
      }
    };

    handleCallback();
  }, [navigate, searchParams]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-foreground/50">Completing sign in...</p>
      </div>
    </div>
  );
}
