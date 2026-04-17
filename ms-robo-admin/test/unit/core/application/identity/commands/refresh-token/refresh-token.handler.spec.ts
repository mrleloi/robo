import { RefreshTokenHandler } from '@core/application/identity/commands/refresh-token/refresh-token.handler';
import { RefreshTokenCommand } from '@core/application/identity/commands/refresh-token/refresh-token.command';
import { LoginResult } from '@core/application/identity/commands/login/login.result';
import {
  createMockSessionRepository,
  createMockTokenService,
  createMockUserRepository,
} from '@test/helpers';
import { InvalidSessionError } from '@core/domain/identity/errors/identity.errors';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('RefreshTokenHandler', () => {
  let handler: RefreshTokenHandler;
  let sessionRepository: ReturnType<typeof createMockSessionRepository>;
  let tokenService: ReturnType<typeof createMockTokenService>;
  let userRepository: ReturnType<typeof createMockUserRepository>;

  const mockUser = {
    id: 'USR-00000001',
    username: 'testuser',
    password: TEST_PASSWORDS.HASHED,
    roleId: 'ROLE-001',
    companyId: 'COMP-001',
    firstName: 'Test',
    lastName: 'User',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockSession = {
    id: 'SESS-00000001',
    userId: 'USR-00000001',
    hash: 'valid-session-hash',
    user: mockUser,
    createdAt: new Date(),
    deletedAt: null,
  };

  const mockUserWithRelations = {
    user: mockUser as any,
    agent: null,
    client: null,
    account: null,
  };

  beforeEach(() => {
    sessionRepository = createMockSessionRepository();
    tokenService = createMockTokenService();
    userRepository = createMockUserRepository();

    handler = new RefreshTokenHandler(
      sessionRepository,
      tokenService,
      userRepository,
    );
  });

  describe('execute', () => {
    it('should successfully refresh tokens with valid session', async () => {
      // Arrange
      const command = new RefreshTokenCommand(
        'SESS-00000001',
        'valid-session-hash',
      );

      sessionRepository.findById.mockResolvedValue(mockSession as any);
      sessionRepository.update.mockResolvedValue(mockSession as any);
      tokenService.signAccessToken.mockResolvedValue({
        token: 'new-access-token',
        tokenExpires: Date.now() + 3600000,
      });
      tokenService.signRefreshToken.mockResolvedValue({
        refreshToken: 'new-refresh-token',
      });
      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations as any,
      );

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeInstanceOf(LoginResult);
      expect(result.token).toBe('new-access-token');
      expect(result.refreshToken).toBe('new-refresh-token');
      expect(result.userWithRelations).toEqual(mockUserWithRelations);
    });

    it('should update session with new hash', async () => {
      // Arrange
      const command = new RefreshTokenCommand(
        'SESS-00000001',
        'valid-session-hash',
      );

      sessionRepository.findById.mockResolvedValue(mockSession as any);
      sessionRepository.update.mockResolvedValue(mockSession as any);
      tokenService.signAccessToken.mockResolvedValue({
        token: 'new-access-token',
        tokenExpires: Date.now() + 3600000,
      });
      tokenService.signRefreshToken.mockResolvedValue({
        refreshToken: 'new-refresh-token',
      });
      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(sessionRepository.update).toHaveBeenCalledWith('SESS-00000001', {
        hash: expect.any(String),
      });
      // Verify new hash is different from old hash
      const updateCall = sessionRepository.update.mock.calls[0];
      expect(updateCall[1].hash).not.toBe('valid-session-hash');
    });

    it('should sign access token with user and session info', async () => {
      // Arrange
      const command = new RefreshTokenCommand(
        'SESS-00000001',
        'valid-session-hash',
      );

      sessionRepository.findById.mockResolvedValue(mockSession as any);
      sessionRepository.update.mockResolvedValue(mockSession as any);
      tokenService.signAccessToken.mockResolvedValue({
        token: 'new-access-token',
        tokenExpires: Date.now() + 3600000,
      });
      tokenService.signRefreshToken.mockResolvedValue({
        refreshToken: 'new-refresh-token',
      });
      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(tokenService.signAccessToken).toHaveBeenCalledWith({
        id: 'USR-00000001',
        roleId: 'ROLE-001',
        sessionId: 'SESS-00000001',
      });
    });

    it('should sign refresh token with session id and new hash', async () => {
      // Arrange
      const command = new RefreshTokenCommand(
        'SESS-00000001',
        'valid-session-hash',
      );

      sessionRepository.findById.mockResolvedValue(mockSession as any);
      sessionRepository.update.mockResolvedValue(mockSession as any);
      tokenService.signAccessToken.mockResolvedValue({
        token: 'new-access-token',
        tokenExpires: Date.now() + 3600000,
      });
      tokenService.signRefreshToken.mockResolvedValue({
        refreshToken: 'new-refresh-token',
      });
      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(tokenService.signRefreshToken).toHaveBeenCalledWith({
        sessionId: 'SESS-00000001',
        hash: expect.any(String),
      });
    });

    it('should throw InvalidSessionError when session not found', async () => {
      // Arrange
      const command = new RefreshTokenCommand('NONEXISTENT', 'some-hash');

      sessionRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidSessionError,
      );
      expect(sessionRepository.update).not.toHaveBeenCalled();
      expect(tokenService.signAccessToken).not.toHaveBeenCalled();
    });

    it('should throw InvalidSessionError when hash does not match', async () => {
      // Arrange
      const command = new RefreshTokenCommand('SESS-00000001', 'wrong-hash');

      sessionRepository.findById.mockResolvedValue(mockSession as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidSessionError,
      );
      expect(sessionRepository.update).not.toHaveBeenCalled();
      expect(tokenService.signAccessToken).not.toHaveBeenCalled();
    });

    it('should load user with relations for response', async () => {
      // Arrange
      const command = new RefreshTokenCommand(
        'SESS-00000001',
        'valid-session-hash',
      );

      sessionRepository.findById.mockResolvedValue(mockSession as any);
      sessionRepository.update.mockResolvedValue(mockSession as any);
      tokenService.signAccessToken.mockResolvedValue({
        token: 'new-access-token',
        tokenExpires: Date.now() + 3600000,
      });
      tokenService.signRefreshToken.mockResolvedValue({
        refreshToken: 'new-refresh-token',
      });
      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.findByIdWithRelations).toHaveBeenCalledWith(
        'USR-00000001',
      );
    });

    it('should use new hash in refresh token (not old hash)', async () => {
      // Arrange
      const command = new RefreshTokenCommand(
        'SESS-00000001',
        'valid-session-hash',
      );

      sessionRepository.findById.mockResolvedValue(mockSession as any);
      sessionRepository.update.mockResolvedValue(mockSession as any);
      tokenService.signAccessToken.mockResolvedValue({
        token: 'new-access-token',
        tokenExpires: Date.now() + 3600000,
      });
      tokenService.signRefreshToken.mockResolvedValue({
        refreshToken: 'new-refresh-token',
      });
      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      const updateHash = sessionRepository.update.mock.calls[0][1].hash;
      const refreshTokenHash =
        tokenService.signRefreshToken.mock.calls[0][0].hash;

      expect(updateHash).toBe(refreshTokenHash);
      expect(refreshTokenHash).not.toBe('valid-session-hash');
    });

    it('should propagate token service errors', async () => {
      // Arrange
      const command = new RefreshTokenCommand(
        'SESS-00000001',
        'valid-session-hash',
      );

      sessionRepository.findById.mockResolvedValue(mockSession as any);
      sessionRepository.update.mockResolvedValue(mockSession as any);
      tokenService.signAccessToken.mockRejectedValue(
        new Error('Token signing failed'),
      );
      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations as any,
      );

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        'Token signing failed',
      );
    });
  });
});
