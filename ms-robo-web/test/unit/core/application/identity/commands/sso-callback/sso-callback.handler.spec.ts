import { SsoCallbackHandler } from '@core/application/identity/commands/sso-callback/sso-callback.handler';
import { SsoCallbackCommand } from '@core/application/identity/commands/sso-callback/sso-callback.command';
import { SsoLoginResult } from '@core/application/identity/commands/sso-callback/sso-callback.result';
import { UserNotFoundError } from '@core/domain/identity/errors/identity.errors';

describe('SsoCallbackHandler', () => {
  let handler: SsoCallbackHandler;
  let userRepository: any;
  let keycloakOidcPort: any;
  let authSessionService: any;

  const mockUser = {
    id: 'user-123',
    username: 'ssouser',
    roleId: 'role-client',
    firstName: 'SSO',
    lastName: 'User',
    keycloakSubjectId: 'kc-subject-abc',
  };

  const mockUserWithRelations = {
    user: mockUser,
    agent: null,
    client: { id: 'client-123', name: 'SSO User', status: 'active' },
    account: null,
  };

  const mockAuthSession = {
    token: 'accessToken123',
    tokenExpires: 3600,
    refreshToken: 'refreshToken123',
    userWithRelations: mockUserWithRelations,
    roleName: 'user',
  };

  const mockKeycloakTokenResult = {
    accessToken: 'kc-access-token',
    idToken: 'kc-id-token',
    refreshToken: 'kc-refresh-token',
  };

  const mockKeycloakClaims = {
    sub: 'kc-subject-abc',
    email: 'sso@example.com',
    preferredUsername: 'ssouser',
  };

  beforeEach(() => {
    userRepository = {
      findByKeycloakSubjectId: jest.fn(),
    };

    keycloakOidcPort = {
      exchangeCode: jest.fn(),
      verifyIdToken: jest.fn(),
    };

    authSessionService = {
      createAuthSession: jest.fn(),
    };

    handler = new SsoCallbackHandler(
      userRepository,
      keycloakOidcPort,
      authSessionService,
    );
  });

  describe('execute', () => {
    it('should exchange code and return SsoLoginResult with idTokenHint', async () => {
      const command = new SsoCallbackCommand(
        'auth-code',
        'code-verifier',
        'http://localhost/callback',
      );

      keycloakOidcPort.exchangeCode.mockResolvedValue(mockKeycloakTokenResult);
      keycloakOidcPort.verifyIdToken.mockResolvedValue(mockKeycloakClaims);
      userRepository.findByKeycloakSubjectId.mockResolvedValue(mockUser);
      authSessionService.createAuthSession.mockResolvedValue(mockAuthSession);

      const result = await handler.execute(command);

      expect(result).toBeInstanceOf(SsoLoginResult);
      expect(result.token).toBe('accessToken123');
      expect(result.refreshToken).toBe('refreshToken123');
      expect(result.tokenExpires).toBe(3600);
      expect(result.idTokenHint).toBe('kc-id-token');
      expect(result.user.id).toBe('user-123');

      expect(keycloakOidcPort.exchangeCode).toHaveBeenCalledWith(
        'auth-code',
        'code-verifier',
        'http://localhost/callback',
      );
      expect(keycloakOidcPort.verifyIdToken).toHaveBeenCalledWith(
        'kc-id-token',
      );
      expect(userRepository.findByKeycloakSubjectId).toHaveBeenCalledWith(
        'kc-subject-abc',
      );
      expect(authSessionService.createAuthSession).toHaveBeenCalledWith({
        user: mockUser,
        allowedRoles: ['trading-representative', 'user'],
      });
    });

    it('should throw UserNotFoundError when user not found by keycloakSubjectId', async () => {
      const command = new SsoCallbackCommand(
        'auth-code',
        'code-verifier',
        'http://localhost/callback',
      );

      keycloakOidcPort.exchangeCode.mockResolvedValue(mockKeycloakTokenResult);
      keycloakOidcPort.verifyIdToken.mockResolvedValue(mockKeycloakClaims);
      userRepository.findByKeycloakSubjectId.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(UserNotFoundError);

      expect(authSessionService.createAuthSession).not.toHaveBeenCalled();
    });
  });
});
