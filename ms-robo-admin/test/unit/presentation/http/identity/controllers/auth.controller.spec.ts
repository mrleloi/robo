import { AuthCqrsController } from '@presentation/http/identity/controllers/auth.controller';
import { LoginCommand } from '@core/application/identity/commands/login/login.command';
import { LogoutCommand } from '@core/application/identity/commands/logout/logout.command';
import { RefreshTokenCommand } from '@core/application/identity/commands/refresh-token/refresh-token.command';
import { LoginResult } from '@core/application/identity/commands/login/login.result';
import { GetUserQuery } from '@core/application/identity/queries/get-user/get-user.query';
import { GetUserResult } from '@core/application/identity/queries/get-user/get-user.result';
import { LoginRequestDto } from '@presentation/http/identity/dto';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';
import {
  setupControllerTest,
  ControllerTestSetup,
  createMockUser,
  createMockUserWithRelations,
} from '@test/helpers/controller-test-utils';

describe('AuthCqrsController', () => {
  let setup: ControllerTestSetup<AuthCqrsController>;

  const mockUser = createMockUser();
  const mockUserWithRelations = createMockUserWithRelations();

  const mockLoginResult: LoginResult = new LoginResult(
    'access-token-123',
    Date.now() + 3600000,
    'refresh-token-123',
    mockUserWithRelations,
  );

  beforeEach(async () => {
    setup = await setupControllerTest(AuthCqrsController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should return login response with valid credentials', async () => {
      const dto: LoginRequestDto = {
        username: 'testuser',
        password: TEST_PASSWORDS.PLAIN,
      };

      setup.commandBus.execute.mockResolvedValue(mockLoginResult);

      const result = await setup.controller.login(dto);

      expect(result).toEqual({
        token: 'access-token-123',
        refreshToken: 'refresh-token-123',
        tokenExpires: mockLoginResult.tokenExpires,
        user: expect.objectContaining({
          id: mockUser.id,
          username: mockUser.username,
          roleId: mockUser.roleId,
          firstName: mockUser.firstName,
          lastName: mockUser.lastName,
          companyId: mockUser.companyId,
          contactId: mockUser.contactId,
          agent: undefined,
          client: undefined,
          account: undefined,
        }),
      });

      expect(setup.commandBus.execute).toHaveBeenCalledWith(
        new LoginCommand('testuser', 'password123'),
      );
    });

    it('should handle special characters in username', async () => {
      const dto: LoginRequestDto = {
        username: 'user.name+test@example',
        password: TEST_PASSWORDS.PLAIN,
      };

      setup.commandBus.execute.mockResolvedValue(mockLoginResult);

      await setup.controller.login(dto);

      expect(setup.commandBus.execute).toHaveBeenCalledWith(
        new LoginCommand('user.name+test@example', 'password123'),
      );
    });

    it('should throw validation error when username is too short', async () => {
      const dto: LoginRequestDto = {
        username: 'ab',
        password: TEST_PASSWORDS.PLAIN,
      };

      await expect(setup.controller.login(dto)).rejects.toThrow();
    });

    it('should throw validation error when username is empty', async () => {
      const dto: LoginRequestDto = {
        username: '',
        password: TEST_PASSWORDS.PLAIN,
      };

      await expect(setup.controller.login(dto)).rejects.toThrow();
    });

    it('should throw validation error when password is too short', async () => {
      const dto: LoginRequestDto = {
        username: 'testuser',
        password: TEST_PASSWORDS.INVALID_SHORT,
      };

      await expect(setup.controller.login(dto)).rejects.toThrow();
    });

    it('should throw validation error when password is empty', async () => {
      const dto: LoginRequestDto = {
        username: 'testuser',
        password: '',
      };

      await expect(setup.controller.login(dto)).rejects.toThrow();
    });

    it('should propagate handler errors', async () => {
      const dto: LoginRequestDto = {
        username: 'wronguser',
        password: TEST_PASSWORDS.WRONG,
      };

      setup.commandBus.execute.mockRejectedValue(
        new Error('Invalid credentials'),
      );

      await expect(setup.controller.login(dto)).rejects.toThrow(
        'Invalid credentials',
      );
    });
  });

  describe('me', () => {
    it('should return current user profile', async () => {
      const mockRequest = {
        user: { id: 'USR-00000001' },
      };

      const mockGetUserResult: GetUserResult = mockUserWithRelations;

      setup.queryBus.execute.mockResolvedValue(mockGetUserResult);

      const result = await setup.controller.me(mockRequest);

      expect(result).toEqual(
        expect.objectContaining({
          id: mockUser.id,
          username: mockUser.username,
          roleId: mockUser.roleId,
          firstName: mockUser.firstName,
          lastName: mockUser.lastName,
          companyId: mockUser.companyId,
          contactId: mockUser.contactId,
          agent: undefined,
          client: undefined,
          account: undefined,
        }),
      );

      expect(setup.queryBus.execute).toHaveBeenCalledWith(
        new GetUserQuery('USR-00000001'),
      );
    });

    it('should return null when user not found', async () => {
      const mockRequest = {
        user: { id: 'NONEXISTENT' },
      };

      setup.queryBus.execute.mockResolvedValue(null);

      const result = await setup.controller.me(mockRequest);

      expect(result).toBeNull();

      expect(setup.queryBus.execute).toHaveBeenCalledWith(
        new GetUserQuery('NONEXISTENT'),
      );
    });

    it('should include agent relation when present', async () => {
      const mockRequest = {
        user: { id: 'USR-00000001' },
      };

      const mockAgent = {
        id: 'AGENT-001',
        name: 'Test Agent',
        shortName: null,
        nric: null,
        tradeGroup: null,
        tradeSource: 'manual',
        branchId: 'BRANCH-001',
      };

      const mockResultWithAgent: GetUserResult = {
        ...mockUserWithRelations,
        agent: mockAgent,
      };

      setup.queryBus.execute.mockResolvedValue(mockResultWithAgent);

      const result = await setup.controller.me(mockRequest);

      expect(result?.agent).toEqual(mockAgent);
    });

    it('should include client relation when present', async () => {
      const mockRequest = {
        user: { id: 'USR-00000001' },
      };

      const mockClient = {
        id: 'CLIENT-001',
        name: 'Test Client',
        shortName: null,
        nric: null,
        gender: null,
        dateOfBirth: null,
        status: 'active',
      };

      const mockResultWithClient: GetUserResult = {
        ...mockUserWithRelations,
        client: mockClient,
      };

      setup.queryBus.execute.mockResolvedValue(mockResultWithClient);

      const result = await setup.controller.me(mockRequest);

      expect(result?.client).toEqual(mockClient);
    });

    it('should include account relation when present', async () => {
      const mockRequest = {
        user: { id: 'USR-00000001' },
      };

      const mockAccount = {
        id: 'ACC-001',
        name: 'Test Account',
        accountGroupId: 'GROUP-001',
        status: 'active',
      };

      const mockResultWithAccount: GetUserResult = {
        ...mockUserWithRelations,
        account: mockAccount,
      };

      setup.queryBus.execute.mockResolvedValue(mockResultWithAccount);

      const result = await setup.controller.me(mockRequest);

      expect(result?.account).toEqual(mockAccount);
    });

    it('should propagate query errors', async () => {
      const mockRequest = {
        user: { id: 'USR-00000001' },
      };

      setup.queryBus.execute.mockRejectedValue(new Error('Database error'));

      await expect(setup.controller.me(mockRequest)).rejects.toThrow(
        'Database error',
      );
    });
  });

  describe('refresh', () => {
    it('should return new tokens with valid refresh token', async () => {
      const mockRequest = {
        user: {
          sessionId: 'SESS-00000001',
          hash: 'session-hash-123',
        },
      };

      setup.commandBus.execute.mockResolvedValue(mockLoginResult);

      const result = await setup.controller.refresh(mockRequest);

      expect(result).toEqual({
        token: 'access-token-123',
        refreshToken: 'refresh-token-123',
        tokenExpires: mockLoginResult.tokenExpires,
        user: expect.objectContaining({
          id: mockUser.id,
          username: mockUser.username,
          roleId: mockUser.roleId,
          firstName: mockUser.firstName,
          lastName: mockUser.lastName,
          companyId: mockUser.companyId,
          contactId: mockUser.contactId,
          agent: undefined,
          client: undefined,
          account: undefined,
        }),
      });

      expect(setup.commandBus.execute).toHaveBeenCalledWith(
        new RefreshTokenCommand('SESS-00000001', 'session-hash-123'),
      );
    });

    it('should propagate handler errors', async () => {
      const mockRequest = {
        user: {
          sessionId: 'SESS-00000001',
          hash: 'invalid-hash',
        },
      };

      setup.commandBus.execute.mockRejectedValue(
        new Error('Invalid refresh token'),
      );

      await expect(setup.controller.refresh(mockRequest)).rejects.toThrow(
        'Invalid refresh token',
      );
    });
  });

  describe('logout', () => {
    it('should logout successfully', async () => {
      const mockRequest = {
        user: {
          sessionId: 'SESS-00000001',
        },
      };

      setup.commandBus.execute.mockResolvedValue(undefined);

      await setup.controller.logout(mockRequest);

      expect(setup.commandBus.execute).toHaveBeenCalledWith(
        new LogoutCommand('SESS-00000001'),
      );
    });

    it('should propagate handler errors', async () => {
      const mockRequest = {
        user: {
          sessionId: 'SESS-00000001',
        },
      };

      setup.commandBus.execute.mockRejectedValue(
        new Error('Session not found'),
      );

      await expect(setup.controller.logout(mockRequest)).rejects.toThrow(
        'Session not found',
      );
    });
  });

  describe('toLoginResponse', () => {
    it('should correctly map LoginResult to LoginResponseDto', async () => {
      setup.commandBus.execute.mockResolvedValue(mockLoginResult);

      const dto: LoginRequestDto = {
        username: 'testuser',
        password: TEST_PASSWORDS.PLAIN,
      };

      const result = await setup.controller.login(dto);

      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('refreshToken');
      expect(result).toHaveProperty('tokenExpires');
      expect(result).toHaveProperty('user');
      expect(typeof result.tokenExpires).toBe('number');
    });
  });

  describe('toUserResponse', () => {
    it('should correctly map User entity to UserResponseDto', async () => {
      setup.commandBus.execute.mockResolvedValue(mockLoginResult);

      const dto: LoginRequestDto = {
        username: 'testuser',
        password: TEST_PASSWORDS.PLAIN,
      };

      const result = await setup.controller.login(dto);

      expect(result.user).toMatchObject({
        id: 'USR-00000001',
        username: 'testuser',
        roleId: 'ROLE-001',
        firstName: 'Test',
        lastName: 'User',
        companyId: 'COMP-001',
      });
      expect(result.user).toHaveProperty('createdAt');
      expect(result.user).toHaveProperty('updatedAt');
    });
  });

  describe('toUserResponseWithRelations', () => {
    it('should include relations when present', async () => {
      const mockRequest = {
        user: { id: 'USR-00000001' },
      };

      const mockAgent = {
        id: 'AGENT-001',
        name: 'Test Agent',
        shortName: null,
        nric: null,
        tradeGroup: null,
        tradeSource: 'manual',
        branchId: 'BRANCH-001',
      };
      const mockClient = {
        id: 'CLIENT-001',
        name: 'Test Client',
        shortName: null,
        nric: null,
        gender: null,
        dateOfBirth: null,
        status: 'active',
      };
      const mockAccount = {
        id: 'ACC-001',
        name: 'Test Account',
        accountGroupId: 'GROUP-001',
        status: 'active',
      };

      const mockResultWithAllRelations: GetUserResult = {
        user: mockUser,
        agent: mockAgent,
        client: mockClient,
        account: mockAccount,
      };

      setup.queryBus.execute.mockResolvedValue(mockResultWithAllRelations);

      const result = await setup.controller.me(mockRequest);

      expect(result?.agent).toEqual(mockAgent);
      expect(result?.client).toEqual(mockClient);
      expect(result?.account).toEqual(mockAccount);
    });

    it('should return undefined for missing relations', async () => {
      setup.commandBus.execute.mockResolvedValue(mockLoginResult);

      const dto: LoginRequestDto = {
        username: 'testuser',
        password: TEST_PASSWORDS.PLAIN,
      };

      const result = await setup.controller.login(dto);

      expect(result.user.agent).toBeUndefined();
      expect(result.user.client).toBeUndefined();
      expect(result.user.account).toBeUndefined();
    });
  });

  describe('toUserResponse mapping', () => {
    it('should map all User fields correctly in login response', async () => {
      setup.commandBus.execute.mockResolvedValue(mockLoginResult);

      const dto: LoginRequestDto = {
        username: 'testuser',
        password: TEST_PASSWORDS.PLAIN,
      };

      const result = await setup.controller.login(dto);

      expect(result.user).toMatchObject({
        id: mockUser.id,
        username: mockUser.username,
        roleId: mockUser.roleId,
        firstName: mockUser.firstName,
        lastName: mockUser.lastName,
        companyId: mockUser.companyId,
        contactId: mockUser.contactId,
        createdAt: mockUser.createdAt,
        updatedAt: mockUser.updatedAt,
      });
    });

    it('should map User fields with relations in me endpoint', async () => {
      const mockRequest = {
        user: { id: 'USR-00000001' },
      };

      setup.queryBus.execute.mockResolvedValue(mockUserWithRelations);

      const result = await setup.controller.me(mockRequest);

      expect(result).toMatchObject({
        id: mockUser.id,
        username: mockUser.username,
        roleId: mockUser.roleId,
        firstName: mockUser.firstName,
        lastName: mockUser.lastName,
        companyId: mockUser.companyId,
        contactId: mockUser.contactId,
        createdAt: mockUser.createdAt,
        updatedAt: mockUser.updatedAt,
      });
    });
  });

  describe('Edge cases', () => {
    it('should handle login with empty relations', async () => {
      const mockResultEmpty: LoginResult = new LoginResult(
        'token-123',
        Date.now() + 3600000,
        'refresh-123',
        { user: mockUser, agent: null, client: null, account: null },
      );

      setup.commandBus.execute.mockResolvedValue(mockResultEmpty);

      const dto: LoginRequestDto = {
        username: 'testuser',
        password: TEST_PASSWORDS.PLAIN,
      };

      const result = await setup.controller.login(dto);

      expect(result.user.agent).toBeUndefined();
      expect(result.user.client).toBeUndefined();
      expect(result.user.account).toBeUndefined();
    });

    it('should handle login with only agent relation', async () => {
      const mockAgent = {
        id: 'AGENT-001',
        name: 'Test Agent',
        shortName: null,
        nric: null,
        tradeGroup: null,
        tradeSource: 'manual',
        branchId: 'BRANCH-001',
      };

      const mockResultAgentOnly: LoginResult = new LoginResult(
        'token-123',
        Date.now() + 3600000,
        'refresh-123',
        { user: mockUser, agent: mockAgent, client: null, account: null },
      );

      setup.commandBus.execute.mockResolvedValue(mockResultAgentOnly);

      const dto: LoginRequestDto = {
        username: 'testuser',
        password: TEST_PASSWORDS.PLAIN,
      };

      const result = await setup.controller.login(dto);

      expect(result.user.agent).toEqual(mockAgent);
      expect(result.user.client).toBeUndefined();
      expect(result.user.account).toBeUndefined();
    });

    it('should handle login with only client relation', async () => {
      const mockClient = {
        id: 'CLIENT-001',
        name: 'Test Client',
        shortName: null,
        nric: null,
        gender: null,
        dateOfBirth: null,
        status: 'active',
      };

      const mockResultClientOnly: LoginResult = new LoginResult(
        'token-123',
        Date.now() + 3600000,
        'refresh-123',
        { user: mockUser, agent: null, client: mockClient, account: null },
      );

      setup.commandBus.execute.mockResolvedValue(mockResultClientOnly);

      const dto: LoginRequestDto = {
        username: 'testuser',
        password: TEST_PASSWORDS.PLAIN,
      };

      const result = await setup.controller.login(dto);

      expect(result.user.agent).toBeUndefined();
      expect(result.user.client).toEqual(mockClient);
      expect(result.user.account).toBeUndefined();
    });

    it('should handle login with only account relation', async () => {
      const mockAccount = {
        id: 'ACC-001',
        name: 'Test Account',
        accountGroupId: 'GROUP-001',
        status: 'active',
      };

      const mockResultAccountOnly: LoginResult = new LoginResult(
        'token-123',
        Date.now() + 3600000,
        'refresh-123',
        { user: mockUser, agent: null, client: null, account: mockAccount },
      );

      setup.commandBus.execute.mockResolvedValue(mockResultAccountOnly);

      const dto: LoginRequestDto = {
        username: 'testuser',
        password: TEST_PASSWORDS.PLAIN,
      };

      const result = await setup.controller.login(dto);

      expect(result.user.agent).toBeUndefined();
      expect(result.user.client).toBeUndefined();
      expect(result.user.account).toEqual(mockAccount);
    });

    it('should handle refresh with complete user data', async () => {
      const mockRefreshRequest = {
        user: {
          sessionId: 'SESS-REFRESH-001',
          hash: 'refresh-hash-456',
        },
      };

      const mockRefreshResult = new LoginResult(
        'new-access-token',
        Date.now() + 3600000,
        'new-refresh-token',
        mockUserWithRelations,
      );

      setup.commandBus.execute.mockResolvedValue(mockRefreshResult);

      const result = await setup.controller.refresh(mockRefreshRequest);

      expect(result.token).toBe('new-access-token');
      expect(result.refreshToken).toBe('new-refresh-token');
      expect(result.user).toHaveProperty('id');
      expect(result.user).toHaveProperty('username');
    });

    it('should handle refresh with empty relations', async () => {
      const mockRefreshRequest = {
        user: {
          sessionId: 'SESS-REFRESH-EMPTY',
          hash: 'refresh-hash-789',
        },
      };

      const mockRefreshResultEmpty = new LoginResult(
        'refresh-token-123',
        Date.now() + 3600000,
        'new-refresh-token',
        { user: mockUser, agent: null, client: null, account: null },
      );

      setup.commandBus.execute.mockResolvedValue(mockRefreshResultEmpty);

      const result = await setup.controller.refresh(mockRefreshRequest);

      expect(result.user.agent).toBeUndefined();
      expect(result.user.client).toBeUndefined();
      expect(result.user.account).toBeUndefined();
    });

    it('should handle me endpoint with null user result', async () => {
      const mockRequest = {
        user: { id: 'USR-NULL-001' },
      };

      setup.queryBus.execute.mockResolvedValue(null);

      const result = await setup.controller.me(mockRequest);

      expect(result).toBeNull();
    });

    it('should handle logout with various session IDs', async () => {
      const sessionIds = ['SESS-001', 'SESS-ABC-123', 'SESS-with-dashes'];

      for (const sessionId of sessionIds) {
        setup.commandBus.execute.mockResolvedValue(undefined);

        const mockRequest = {
          user: { sessionId },
        };

        await setup.controller.logout(mockRequest);

        expect(setup.commandBus.execute).toHaveBeenCalledWith(
          new LogoutCommand(sessionId),
        );
      }
    });
  });
});
