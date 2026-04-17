import { Test, TestingModule } from '@nestjs/testing';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { AuthCqrsController } from '@presentation/http/identity/controllers/auth.controller';
import { LoginCommand } from '@core/application/identity/commands/login/login.command';
import { LogoutCommand } from '@core/application/identity/commands/logout/logout.command';
import { RefreshTokenCommand } from '@core/application/identity/commands/refresh-token/refresh-token.command';
import { GetUserQuery } from '@core/application/identity/queries/get-user/get-user.query';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

const createMockUser = (overrides: Record<string, any> = {}) => ({
  id: 'user-1',
  username: 'testuser',
  roleId: 'role-1',
  firstName: 'Test',
  lastName: 'User',
  companyId: 'company-1',
  contactId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

const createMockUserWithRelations = (
  userOverrides: Record<string, any> = {},
  relations: Record<string, any> = {},
) => ({
  user: createMockUser(userOverrides),
  agent: null,
  client: null,
  account: null,
  ...relations,
});

const createMockLoginResult = (
  overrides: Record<string, any> = {},
  userOverrides: Record<string, any> = {},
  relations: Record<string, any> = {},
) => ({
  token: 'access-token',
  refreshToken: 'refresh-token',
  tokenExpires: new Date().getTime(),
  userWithRelations: createMockUserWithRelations(userOverrides, relations),
  ...overrides,
});

describe('AuthCqrsController', () => {
  let controller: AuthCqrsController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;

  beforeEach(async () => {
    commandBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<CommandBus>;

    queryBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<QueryBus>;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthCqrsController],
      providers: [
        { provide: CommandBus, useValue: commandBus },
        { provide: QueryBus, useValue: queryBus },
      ],
    }).compile();

    controller = module.get<AuthCqrsController>(AuthCqrsController);
  });

  describe('login', () => {
    it('should execute LoginCommand with credentials', async () => {
      const loginDto = { username: 'testuser', password: TEST_PASSWORDS.PLAIN };
      const loginResult = createMockLoginResult({}, { contactId: 'contact-1' });

      commandBus.execute.mockResolvedValue(loginResult);

      const result = await controller.login(loginDto);

      expect(commandBus.execute).toHaveBeenCalledWith(expect.any(LoginCommand));
      expect(commandBus.execute).toHaveBeenCalledWith(
        new LoginCommand(loginDto.username, loginDto.password),
      );
      expect(result.token).toBe(loginResult.token);
      expect(result.refreshToken).toBe(loginResult.refreshToken);
      expect(result.user.id).toBe(loginResult.userWithRelations.user.id);
    });

    it('should map user relations correctly', async () => {
      const loginDto = { username: 'testuser', password: TEST_PASSWORDS.PLAIN };
      const loginResult = createMockLoginResult(
        {},
        {},
        {
          agent: { id: 'agent-1', name: 'Agent One' },
          client: { id: 'client-1', name: 'Client One' },
          account: { id: 'account-1', name: 'Account One' },
        },
      );

      commandBus.execute.mockResolvedValue(loginResult);

      const result = await controller.login(loginDto);

      expect(result.user.agent).toEqual(loginResult.userWithRelations.agent);
      expect(result.user.client).toEqual(loginResult.userWithRelations.client);
      expect(result.user.account).toEqual(
        loginResult.userWithRelations.account,
      );
    });
  });

  describe('me', () => {
    it('should execute GetUserQuery with user ID from request', async () => {
      const userId = 'user-123';
      const userResult = createMockUserWithRelations({ id: userId });

      queryBus.execute.mockResolvedValue(userResult);

      const request = { user: { id: userId } };
      const result = await controller.me(request);

      expect(queryBus.execute).toHaveBeenCalledWith(expect.any(GetUserQuery));
      expect(queryBus.execute).toHaveBeenCalledWith(new GetUserQuery(userId));
      expect(result?.id).toBe(userId);
    });

    it('should return null when user not found', async () => {
      queryBus.execute.mockResolvedValue(null);

      const request = { user: { id: 'nonexistent-user' } };
      const result = await controller.me(request);

      expect(result).toBeNull();
    });

    it('should map user response with relations', async () => {
      const userResult = createMockUserWithRelations(
        { contactId: 'contact-1' },
        { agent: { id: 'agent-1' }, account: { id: 'account-1' } },
      );

      queryBus.execute.mockResolvedValue(userResult);

      const request = { user: { id: 'user-1' } };
      const result = await controller.me(request);

      expect(result?.agent).toEqual(userResult.agent);
      expect(result?.client).toBeUndefined();
      expect(result?.account).toEqual(userResult.account);
    });

    it('should add role from JWT when present on request.user', async () => {
      const userResult = createMockUserWithRelations();

      queryBus.execute.mockResolvedValue(userResult);

      const request = { user: { id: 'user-1', role: 'admin' } };
      const result = await controller.me(request);

      expect(result?.role).toBe('admin');
    });

    it('should not set role when request.user.role is absent', async () => {
      const userResult = createMockUserWithRelations();

      queryBus.execute.mockResolvedValue(userResult);

      const request = { user: { id: 'user-1' } };
      const result = await controller.me(request);

      expect(result?.role).toBeUndefined();
    });
  });

  describe('login role mapping', () => {
    it('should include roleName in login response when present', async () => {
      const loginDto = { username: 'testuser', password: TEST_PASSWORDS.PLAIN };
      const loginResult = createMockLoginResult({ roleName: 'admin' });

      commandBus.execute.mockResolvedValue(loginResult);

      const result = await controller.login(loginDto);

      expect(result.user.role).toBe('admin');
    });

    it('should not set role in login response when roleName is absent', async () => {
      const loginDto = { username: 'testuser', password: TEST_PASSWORDS.PLAIN };
      const loginResult = createMockLoginResult();

      commandBus.execute.mockResolvedValue(loginResult);

      const result = await controller.login(loginDto);

      expect(result.user.role).toBeUndefined();
    });
  });

  describe('refresh', () => {
    it('should execute RefreshTokenCommand with session info', async () => {
      const sessionId = 'session-123';
      const hash = 'refresh-hash';
      const refreshResult = createMockLoginResult({
        token: 'new-access-token',
        refreshToken: 'new-refresh-token',
      });

      commandBus.execute.mockResolvedValue(refreshResult);

      const request = { user: { sessionId, hash } };
      const result = await controller.refresh(request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(RefreshTokenCommand),
      );
      expect(commandBus.execute).toHaveBeenCalledWith(
        new RefreshTokenCommand(sessionId, hash),
      );
      expect(result.token).toBe(refreshResult.token);
      expect(result.refreshToken).toBe(refreshResult.refreshToken);
    });
  });

  describe('logout', () => {
    it('should execute LogoutCommand with session ID', async () => {
      const sessionId = 'session-123';

      commandBus.execute.mockResolvedValue(undefined);

      const request = { user: { sessionId } };
      await controller.logout(request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(LogoutCommand),
      );
      expect(commandBus.execute).toHaveBeenCalledWith(
        new LogoutCommand(sessionId),
      );
    });

    it('should return void after logout', async () => {
      commandBus.execute.mockResolvedValue(undefined);

      const request = { user: { sessionId: 'session-123' } };
      const result = await controller.logout(request);

      expect(result).toBeUndefined();
    });
  });
});
