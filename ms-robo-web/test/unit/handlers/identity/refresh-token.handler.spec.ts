import { RefreshTokenHandler } from '@core/application/identity/commands/refresh-token/refresh-token.handler';
import { RefreshTokenCommand } from '@core/application/identity/commands/refresh-token/refresh-token.command';
import { InvalidSessionError } from '@core/domain/identity/errors/identity.errors';

describe('RefreshTokenHandler', () => {
  let handler: RefreshTokenHandler;
  let sessionRepository: any;
  let tokenService: any;
  let userRepository: any;
  let roleRepository: any;

  const mockUser = {
    id: 'user-123',
    username: 'johndoe',
    roleId: 'role-client',
    firstName: 'John',
    lastName: 'Doe',
  };

  const mockSession = {
    id: 'session-123',
    user: mockUser,
    hash: 'validHash123',
  };

  const mockUserWithRelations = {
    user: mockUser,
    agent: null,
    client: { id: 'client-123', name: 'John Doe', status: 'active' },
    account: null,
  };

  const mockRole = {
    id: 'role-client',
    name: 'user',
    permissions: [
      { permissionCode: 'portfolio:read', scope: 'own' },
      { permissionCode: 'account:read', scope: 'own' },
    ],
  };

  const setupSuccessfulRefreshMocks = () => {
    sessionRepository.findById.mockResolvedValue(mockSession);
    sessionRepository.update.mockResolvedValue(undefined);
    roleRepository.findByIdWithPermissions.mockResolvedValue(mockRole);
    tokenService.signAccessToken.mockResolvedValue({
      token: 'newAccessToken',
      tokenExpires: 3600,
    });
    tokenService.signRefreshToken.mockResolvedValue({
      refreshToken: 'newRefreshToken',
    });
    userRepository.findByIdWithRelations.mockResolvedValue(
      mockUserWithRelations,
    );
  };

  beforeEach(() => {
    sessionRepository = {
      findById: jest.fn(),
      update: jest.fn(),
    };

    tokenService = {
      signAccessToken: jest.fn(),
      signRefreshToken: jest.fn(),
    };

    userRepository = {
      findByIdWithRelations: jest.fn(),
    };

    roleRepository = {
      findByIdWithPermissions: jest.fn(),
    };

    handler = new RefreshTokenHandler(
      sessionRepository,
      tokenService,
      userRepository,
      roleRepository,
    );
  });

  describe('execute', () => {
    it('should refresh tokens successfully', async () => {
      const command = new RefreshTokenCommand('session-123', 'validHash123');
      setupSuccessfulRefreshMocks();

      const result = await handler.execute(command);

      expect(result.token).toBe('newAccessToken');
      expect(result.refreshToken).toBe('newRefreshToken');
      expect(result.tokenExpires).toBe(3600);
      expect(result.user.id).toBe('user-123');
      expect(result.user.username).toBe('johndoe');
    });

    it('should throw error when session not found', async () => {
      const command = new RefreshTokenCommand(
        'nonexistent-session',
        'someHash',
      );

      sessionRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidSessionError,
      );
      expect(sessionRepository.update).not.toHaveBeenCalled();
    });

    it('should throw error when hash does not match', async () => {
      const command = new RefreshTokenCommand('session-123', 'wrongHash');

      sessionRepository.findById.mockResolvedValue(mockSession);

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidSessionError,
      );
      expect(sessionRepository.update).not.toHaveBeenCalled();
    });

    it('should update session with new hash', async () => {
      const command = new RefreshTokenCommand('session-123', 'validHash123');
      setupSuccessfulRefreshMocks();

      await handler.execute(command);

      expect(sessionRepository.update).toHaveBeenCalledWith('session-123', {
        hash: expect.any(String),
      });
    });

    it('should generate new tokens with user info and permissions', async () => {
      const command = new RefreshTokenCommand('session-123', 'validHash123');
      setupSuccessfulRefreshMocks();

      await handler.execute(command);

      expect(roleRepository.findByIdWithPermissions).toHaveBeenCalledWith(
        'role-client',
      );
      expect(tokenService.signAccessToken).toHaveBeenCalledWith({
        id: 'user-123',
        role: 'user',
        roleId: 'role-client',
        sessionId: 'session-123',
        permissions: [
          { code: 'portfolio:read', scope: 'own' },
          { code: 'account:read', scope: 'own' },
        ],
      });
    });

    it('should use new hash for refresh token', async () => {
      const command = new RefreshTokenCommand('session-123', 'validHash123');
      setupSuccessfulRefreshMocks();

      await handler.execute(command);

      expect(tokenService.signRefreshToken).toHaveBeenCalledWith({
        sessionId: 'session-123',
        hash: expect.any(String),
      });

      // Verify the new hash used for refresh token matches the one stored in session
      const updateCall = sessionRepository.update.mock.calls[0];
      const refreshCall = tokenService.signRefreshToken.mock.calls[0];
      expect(updateCall[1].hash).toBe(refreshCall[0].hash);
    });

    it('should load user with relations for response', async () => {
      const command = new RefreshTokenCommand('session-123', 'validHash123');
      setupSuccessfulRefreshMocks();

      await handler.execute(command);

      expect(userRepository.findByIdWithRelations).toHaveBeenCalledWith(
        'user-123',
      );
    });

    it('should throw error when role not found', async () => {
      const command = new RefreshTokenCommand('session-123', 'validHash123');

      sessionRepository.findById.mockResolvedValue(mockSession);
      sessionRepository.update.mockResolvedValue(undefined);
      roleRepository.findByIdWithPermissions.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidSessionError,
      );
    });
  });
});
