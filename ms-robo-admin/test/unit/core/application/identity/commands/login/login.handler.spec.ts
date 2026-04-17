import { LoginHandler } from '@core/application/identity/commands/login/login.handler';
import { LoginCommand } from '@core/application/identity/commands/login/login.command';
import { LoginResult } from '@core/application/identity/commands/login/login.result';
import { createIdentityMocks, createMockRoleRepository } from '@test/helpers';
import {
  InvalidCredentialsError,
  IncorrectPasswordError,
} from '@core/domain/identity/errors/identity.errors';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('LoginHandler', () => {
  let handler: LoginHandler;
  let userRepository: ReturnType<typeof createIdentityMocks>['userRepository'];
  let sessionRepository: ReturnType<
    typeof createIdentityMocks
  >['sessionRepository'];
  let tokenService: ReturnType<typeof createIdentityMocks>['tokenService'];
  let passwordHasher: ReturnType<typeof createIdentityMocks>['passwordHasher'];
  let roleRepository: ReturnType<typeof createMockRoleRepository>;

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
    hash: 'session-hash-123',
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

  const mockRole = {
    id: 'ROLE-001',
    name: 'staff',
    description: 'Staff role',
    permissions: [
      { permissionCode: 'users:read', scope: 'global' as const },
      { permissionCode: 'accounts:read', scope: 'company' as const },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    const mocks = createIdentityMocks();
    userRepository = mocks.userRepository;
    sessionRepository = mocks.sessionRepository;
    tokenService = mocks.tokenService;
    passwordHasher = mocks.passwordHasher;
    roleRepository = createMockRoleRepository();

    handler = new LoginHandler(
      userRepository,
      sessionRepository,
      tokenService,
      passwordHasher,
      roleRepository as any,
    );
  });

  describe('execute', () => {
    it('should successfully login with valid credentials', async () => {
      // Arrange
      const command = new LoginCommand('testuser', TEST_PASSWORDS.PLAIN);

      userRepository.findByUsername.mockResolvedValue(mockUser as any);
      passwordHasher.compare.mockResolvedValue(true);
      sessionRepository.create.mockResolvedValue(mockSession as any);
      roleRepository.findByIdWithPermissions.mockResolvedValue(mockRole as any);
      tokenService.signAccessToken.mockResolvedValue({
        token: 'access-token-123',
        tokenExpires: Date.now() + 3600000,
      });
      tokenService.signRefreshToken.mockResolvedValue({
        refreshToken: 'refresh-token-123',
      });
      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations as any,
      );

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeInstanceOf(LoginResult);
      expect(result.token).toBe('access-token-123');
      expect(result.refreshToken).toBe('refresh-token-123');
      expect(result.userWithRelations).toEqual(mockUserWithRelations);
    });

    it('should verify password using password hasher', async () => {
      // Arrange
      const command = new LoginCommand('testuser', TEST_PASSWORDS.PLAIN);

      userRepository.findByUsername.mockResolvedValue(mockUser as any);
      passwordHasher.compare.mockResolvedValue(true);
      sessionRepository.create.mockResolvedValue(mockSession as any);
      roleRepository.findByIdWithPermissions.mockResolvedValue(mockRole as any);
      tokenService.signAccessToken.mockResolvedValue({
        token: 'access-token',
        tokenExpires: Date.now() + 3600000,
      });
      tokenService.signRefreshToken.mockResolvedValue({
        refreshToken: 'refresh-token',
      });
      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(passwordHasher.compare).toHaveBeenCalledWith(
        TEST_PASSWORDS.PLAIN,
        TEST_PASSWORDS.HASHED,
      );
    });

    it('should create a session with user and hash', async () => {
      // Arrange
      const command = new LoginCommand('testuser', TEST_PASSWORDS.PLAIN);

      userRepository.findByUsername.mockResolvedValue(mockUser as any);
      passwordHasher.compare.mockResolvedValue(true);
      sessionRepository.create.mockResolvedValue(mockSession as any);
      roleRepository.findByIdWithPermissions.mockResolvedValue(mockRole as any);
      tokenService.signAccessToken.mockResolvedValue({
        token: 'access-token',
        tokenExpires: Date.now() + 3600000,
      });
      tokenService.signRefreshToken.mockResolvedValue({
        refreshToken: 'refresh-token',
      });
      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(sessionRepository.create).toHaveBeenCalledWith({
        user: mockUser,
        hash: expect.any(String),
      });
    });

    it('should include permissions in access token when user has a role', async () => {
      // Arrange
      const command = new LoginCommand('testuser', TEST_PASSWORDS.PLAIN);

      userRepository.findByUsername.mockResolvedValue(mockUser as any);
      passwordHasher.compare.mockResolvedValue(true);
      sessionRepository.create.mockResolvedValue(mockSession as any);
      roleRepository.findByIdWithPermissions.mockResolvedValue(mockRole as any);
      tokenService.signAccessToken.mockResolvedValue({
        token: 'access-token',
        tokenExpires: Date.now() + 3600000,
      });
      tokenService.signRefreshToken.mockResolvedValue({
        refreshToken: 'refresh-token',
      });
      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(tokenService.signAccessToken).toHaveBeenCalledWith({
        id: 'USR-00000001',
        role: 'staff',
        roleId: 'ROLE-001',
        sessionId: 'SESS-00000001',
        permissions: [
          { code: 'users:read', scope: 'global' },
          { code: 'accounts:read', scope: 'company' },
        ],
      });
    });

    it('should sign refresh token with session id and hash', async () => {
      // Arrange
      const command = new LoginCommand('testuser', TEST_PASSWORDS.PLAIN);

      userRepository.findByUsername.mockResolvedValue(mockUser as any);
      passwordHasher.compare.mockResolvedValue(true);
      sessionRepository.create.mockResolvedValue(mockSession as any);
      roleRepository.findByIdWithPermissions.mockResolvedValue(mockRole as any);
      tokenService.signAccessToken.mockResolvedValue({
        token: 'access-token',
        tokenExpires: Date.now() + 3600000,
      });
      tokenService.signRefreshToken.mockResolvedValue({
        refreshToken: 'refresh-token',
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

    it('should throw InvalidCredentialsError when user not found', async () => {
      // Arrange
      const command = new LoginCommand('nonexistent', TEST_PASSWORDS.PLAIN);

      userRepository.findByUsername.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidCredentialsError,
      );
      expect(passwordHasher.compare).not.toHaveBeenCalled();
      expect(sessionRepository.create).not.toHaveBeenCalled();
    });

    it('should throw IncorrectPasswordError when user has no password', async () => {
      // Arrange
      const command = new LoginCommand('testuser', TEST_PASSWORDS.PLAIN);
      const userWithoutPassword = { ...mockUser, password: null };

      userRepository.findByUsername.mockResolvedValue(
        userWithoutPassword as any,
      );

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        IncorrectPasswordError,
      );
      expect(passwordHasher.compare).not.toHaveBeenCalled();
    });

    it('should throw InvalidCredentialsError when password is invalid', async () => {
      // Arrange
      const command = new LoginCommand('testuser', TEST_PASSWORDS.WRONG);

      userRepository.findByUsername.mockResolvedValue(mockUser as any);
      passwordHasher.compare.mockResolvedValue(false);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidCredentialsError,
      );
      expect(sessionRepository.create).not.toHaveBeenCalled();
    });

    it('should reject user without roleId', async () => {
      // Arrange
      const command = new LoginCommand('testuser', TEST_PASSWORDS.PLAIN);
      const userWithoutRole = { ...mockUser, roleId: null };

      userRepository.findByUsername.mockResolvedValue(userWithoutRole as any);
      passwordHasher.compare.mockResolvedValue(true);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidCredentialsError,
      );
      expect(sessionRepository.create).not.toHaveBeenCalled();
    });

    it('should handle role without permissions', async () => {
      // Arrange
      const command = new LoginCommand('testuser', TEST_PASSWORDS.PLAIN);
      const roleWithoutPermissions = { ...mockRole, permissions: null };

      userRepository.findByUsername.mockResolvedValue(mockUser as any);
      passwordHasher.compare.mockResolvedValue(true);
      sessionRepository.create.mockResolvedValue(mockSession as any);
      roleRepository.findByIdWithPermissions.mockResolvedValue(
        roleWithoutPermissions as any,
      );
      tokenService.signAccessToken.mockResolvedValue({
        token: 'access-token',
        tokenExpires: Date.now() + 3600000,
      });
      tokenService.signRefreshToken.mockResolvedValue({
        refreshToken: 'refresh-token',
      });
      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(tokenService.signAccessToken).toHaveBeenCalledWith({
        id: 'USR-00000001',
        role: 'staff',
        roleId: 'ROLE-001',
        sessionId: 'SESS-00000001',
        permissions: [],
      });
    });

    it('should reject when role not found', async () => {
      // Arrange
      const command = new LoginCommand('testuser', TEST_PASSWORDS.PLAIN);

      userRepository.findByUsername.mockResolvedValue(mockUser as any);
      passwordHasher.compare.mockResolvedValue(true);
      roleRepository.findByIdWithPermissions.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidCredentialsError,
      );
      expect(sessionRepository.create).not.toHaveBeenCalled();
    });

    it('should reject user with client role', async () => {
      // Arrange
      const command = new LoginCommand('testuser', TEST_PASSWORDS.PLAIN);
      const clientRole = { ...mockRole, name: 'user' };

      userRepository.findByUsername.mockResolvedValue(mockUser as any);
      passwordHasher.compare.mockResolvedValue(true);
      roleRepository.findByIdWithPermissions.mockResolvedValue(
        clientRole as any,
      );

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidCredentialsError,
      );
      expect(sessionRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('credential validation', () => {
    it('should reject empty username', async () => {
      // Arrange
      const command = new LoginCommand('', TEST_PASSWORDS.PLAIN);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow();
    });

    it('should reject empty password', async () => {
      // Arrange
      const command = new LoginCommand('testuser', '');

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow();
    });

    it('should handle whitespace-only username', async () => {
      // Arrange
      const command = new LoginCommand('   ', TEST_PASSWORDS.PLAIN);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow();
    });

    it('should handle whitespace-only password', async () => {
      // Arrange
      const command = new LoginCommand('testuser', '   ');

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow();
    });
  });
});
