import { SsoLogoutHandler } from '@core/application/identity/commands/sso-logout/sso-logout.handler';
import { SsoLogoutCommand } from '@core/application/identity/commands/sso-logout/sso-logout.command';
import { SsoLogoutResult } from '@core/application/identity/commands/sso-logout/sso-logout.result';

describe('SsoLogoutHandler', () => {
  let handler: SsoLogoutHandler;
  let sessionRepository: any;
  let keycloakOidcPort: any;

  beforeEach(() => {
    sessionRepository = {
      deleteById: jest.fn().mockResolvedValue(undefined),
    };

    keycloakOidcPort = {
      logout: jest.fn(),
    };

    handler = new SsoLogoutHandler(sessionRepository, keycloakOidcPort);
  });

  describe('execute', () => {
    it('should delete session and return Keycloak logout URL when idTokenHint provided', async () => {
      const command = new SsoLogoutCommand('session-123', 'id-token-hint');
      const logoutUrl =
        'https://keycloak.example.com/realms/test/protocol/openid-connect/logout?id_token_hint=id-token-hint';

      keycloakOidcPort.logout.mockResolvedValue(logoutUrl);

      const result = await handler.execute(command);

      expect(result).toBeInstanceOf(SsoLogoutResult);
      expect(result.logoutUrl).toBe(logoutUrl);
      expect(sessionRepository.deleteById).toHaveBeenCalledWith('session-123');
      expect(keycloakOidcPort.logout).toHaveBeenCalledWith('id-token-hint');
    });

    it('should delete session and return null logoutUrl when idTokenHint missing', async () => {
      const command = new SsoLogoutCommand('session-456');

      const result = await handler.execute(command);

      expect(result).toBeInstanceOf(SsoLogoutResult);
      expect(result.logoutUrl).toBeNull();
      expect(sessionRepository.deleteById).toHaveBeenCalledWith('session-456');
      expect(keycloakOidcPort.logout).not.toHaveBeenCalled();
    });

    it('should delete session and return null logoutUrl when Keycloak logout fails', async () => {
      const command = new SsoLogoutCommand('session-789', 'id-token-hint');

      keycloakOidcPort.logout.mockRejectedValue(
        new Error('Keycloak unreachable'),
      );

      const result = await handler.execute(command);

      expect(result).toBeInstanceOf(SsoLogoutResult);
      expect(result.logoutUrl).toBeNull();
      expect(sessionRepository.deleteById).toHaveBeenCalledWith('session-789');
      expect(keycloakOidcPort.logout).toHaveBeenCalledWith('id-token-hint');
    });
  });
});
