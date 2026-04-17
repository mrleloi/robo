import { LoginHandler } from '@core/application/identity/commands/login/login.handler';
import { LoginCommand } from '@core/application/identity/commands/login/login.command';
import {
  InvalidCredentialsError,
  IncorrectPasswordError,
} from '@core/domain/identity/errors/identity.errors';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('LoginHandler', () => {
  let handler: LoginHandler;
  let userRepository: any;
  let passwordHasher: any;
  let authSessionService: any;

  const mockUser = {
    id: 'user-123',
    username: 'johndoe',
    password: TEST_PASSWORDS.HASHED,
    roleId: 'role-client',
    firstName: 'John',
    lastName: 'Doe',
  };

  const mockUserWithRelations = {
    user: mockUser,
    agent: null,
    client: { id: 'client-123', name: 'John Doe', status: 'active' },
    account: null,
  };

  const mockAuthSession = {
    token: 'accessToken123',
    tokenExpires: 3600,
    refreshToken: 'refreshToken123',
    userWithRelations: mockUserWithRelations,
    roleName: 'user',
  };

  beforeEach(() => {
    userRepository = {
      findByUsername: jest.fn(),
    };

    passwordHasher = {
      compare: jest.fn(),
    };

    authSessionService = {
      createAuthSession: jest.fn(),
    };

    handler = new LoginHandler(
      userRepository,
      passwordHasher,
      authSessionService,
    );
  });

  describe('execute', () => {
    it('should login successfully with valid credentials', async () => {
      const command = new LoginCommand('johndoe', TEST_PASSWORDS.PLAIN);

      userRepository.findByUsername.mockResolvedValue(mockUser);
      passwordHasher.compare.mockResolvedValue(true);
      authSessionService.createAuthSession.mockResolvedValue(mockAuthSession);

      const result = await handler.execute(command);

      expect(result.token).toBe('accessToken123');
      expect(result.refreshToken).toBe('refreshToken123');
      expect(result.tokenExpires).toBe(3600);
      expect(result.user.id).toBe('user-123');
      expect(result.user.username).toBe('johndoe');
      expect(userRepository.findByUsername).toHaveBeenCalledWith('johndoe');
      expect(passwordHasher.compare).toHaveBeenCalledWith(
        TEST_PASSWORDS.PLAIN,
        TEST_PASSWORDS.HASHED,
      );
      expect(authSessionService.createAuthSession).toHaveBeenCalledWith(
        expect.objectContaining({
          user: mockUser,
        }),
      );
    });

    it('should throw error when user not found', async () => {
      const command = new LoginCommand('nonexistent', TEST_PASSWORDS.PLAIN);

      userRepository.findByUsername.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidCredentialsError,
      );
      expect(passwordHasher.compare).not.toHaveBeenCalled();
    });

    it('should throw error when user has no password', async () => {
      const command = new LoginCommand('johndoe', TEST_PASSWORDS.PLAIN);

      const userWithoutPassword = { ...mockUser, password: null };
      userRepository.findByUsername.mockResolvedValue(userWithoutPassword);

      await expect(handler.execute(command)).rejects.toThrow(
        IncorrectPasswordError,
      );
    });

    it('should throw error when password is invalid', async () => {
      const command = new LoginCommand('johndoe', TEST_PASSWORDS.WRONG);

      userRepository.findByUsername.mockResolvedValue(mockUser);
      passwordHasher.compare.mockResolvedValue(false);

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidCredentialsError,
      );
    });

    it('should delegate role validation and token generation to AuthSessionService', async () => {
      const command = new LoginCommand('johndoe', TEST_PASSWORDS.PLAIN);

      userRepository.findByUsername.mockResolvedValue(mockUser);
      passwordHasher.compare.mockResolvedValue(true);
      authSessionService.createAuthSession.mockResolvedValue(mockAuthSession);

      await handler.execute(command);

      expect(authSessionService.createAuthSession).toHaveBeenCalledWith({
        user: mockUser,
        allowedRoles: ['trading-representative', 'user'],
      });
    });

    it('should not create session when password is invalid', async () => {
      const command = new LoginCommand('johndoe', TEST_PASSWORDS.WRONG);

      userRepository.findByUsername.mockResolvedValue(mockUser);
      passwordHasher.compare.mockResolvedValue(false);

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidCredentialsError,
      );

      expect(authSessionService.createAuthSession).not.toHaveBeenCalled();
    });
  });
});
