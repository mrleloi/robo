import { describe, expect, it } from 'vitest';

import { getAuthorizeUrl, getLogoutUrl, keycloakConfig } from './keycloak';

describe('keycloak config', () => {
  describe('keycloakConfig', () => {
    it('should export config with default empty strings', () => {
      expect(keycloakConfig).toHaveProperty('url');
      expect(keycloakConfig).toHaveProperty('realm');
      expect(keycloakConfig).toHaveProperty('clientId');
    });
  });

  describe('getAuthorizeUrl', () => {
    it('should build correct authorize URL with all parameters', () => {
      const url = getAuthorizeUrl('challenge-123', 'state-abc', 'nonce-xyz', 'http://localhost/cb');

      expect(url).toContain('/protocol/openid-connect/auth?');
      expect(url).toContain('client_id=');
      expect(url).toContain('response_type=code');
      expect(url).toContain('scope=openid');
      expect(url).toContain('redirect_uri=http%3A%2F%2Flocalhost%2Fcb');
      expect(url).toContain('code_challenge=challenge-123');
      expect(url).toContain('code_challenge_method=S256');
      expect(url).toContain('state=state-abc');
      expect(url).toContain('nonce=nonce-xyz');
    });

    it('should construct URL using keycloak config realm', () => {
      const url = getAuthorizeUrl('c', 's', 'n', 'http://localhost');
      expect(url).toContain(`/realms/${keycloakConfig.realm}/`);
    });
  });

  describe('getLogoutUrl', () => {
    it('should build correct logout URL with parameters', () => {
      const url = getLogoutUrl('id-token-hint', 'http://localhost/login');

      expect(url).toContain('/protocol/openid-connect/logout?');
      expect(url).toContain('id_token_hint=id-token-hint');
      expect(url).toContain('post_logout_redirect_uri=http%3A%2F%2Flocalhost%2Flogin');
    });

    it('should construct URL using keycloak config realm', () => {
      const url = getLogoutUrl('hint', 'http://localhost');
      expect(url).toContain(`/realms/${keycloakConfig.realm}/`);
    });
  });
});
