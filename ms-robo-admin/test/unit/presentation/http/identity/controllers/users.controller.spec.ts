import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { getRepositoryToken } from '@nestjs/typeorm';
import { setupControllerTest } from '@test/helpers';
import { UsersController } from '@presentation/http/identity/controllers/users.controller';
import { CreateUserCommand } from '@core/application/identity/commands/create-user/create-user.command';
import { UpdateUserCommand } from '@core/application/identity/commands/update-user/update-user.command';
import { DeleteUserCommand } from '@core/application/identity/commands/delete-user/delete-user.command';
import { GetUserQuery } from '@core/application/identity/queries/get-user/get-user.query';
import { GetUsersQuery } from '@core/application/identity/queries/get-users/get-users.query';
import type { User } from '@core/domain/identity/entities/user.entity';
import type { UserWithRelations } from '@core/application/identity/ports/user-repository.port';
import type { CreateUserResult } from '@core/application/identity/commands/create-user/create-user.result';
import type { UpdateUserResult } from '@core/application/identity/commands/update-user/update-user.result';
import type { GetUserResult } from '@core/application/identity/queries/get-user/get-user.result';
import type { GetUsersResult } from '@core/application/identity/queries/get-users/get-users.result';
import { ExportUsersQuery } from '@core/application/identity/queries/export-users/export-users.query';
import { GetManagedClientsQuery } from '@core/application/identity/queries/get-managed-clients/get-managed-clients.query';
import { BulkImportUsersCommand } from '@core/application/identity/commands/bulk-import-users/bulk-import-users.command';
import type { ExportUsersResult } from '@core/application/identity/queries/export-users/export-users.result';
import type { BulkImportUsersResult } from '@core/application/identity/commands/bulk-import-users/bulk-import-users.result';
import {
  TrCodeEntity,
  TrCodeAccountEntity,
  ClientEntity,
  ClientAccountEntity,
} from '@persistence/entities';
import { TrCodeClientEntity } from '@persistence/entities/organization';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import {
  CreateUserDto,
  UpdateUserDto,
  QueryUsersDto,
} from '@presentation/http/identity/dto';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('UsersController', () => {
  let controller: UsersController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;
  let trCodeRepo: any;
  let trCodeClientRepo: any;
  let trCodeAccountRepo: any;
  let clientRepo: any;
  let clientAccountRepo: any;
  let idGenerator: any;

  const mockUser: User = {
    id: 'USR-00000001',
    username: 'testuser',
    password: TEST_PASSWORDS.HASHED,
    roleId: 'ROLE-001',
    companyId: 'COMP-001',
    firstName: 'Test',
    lastName: 'User',
    contactId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: undefined,
    get fullName() {
      return 'Test User';
    },
    isDeleted() {
      return false;
    },
  } as User;

  const mockUserWithRelations: UserWithRelations = {
    user: mockUser,
    agent: null,
    client: null,
    account: null,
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

  function createManagerQb(overrides: Partial<Record<string, jest.Mock>> = {}) {
    return {
      select: jest.fn().mockReturnThis(),
      from: jest.fn().mockReturnThis(),
      innerJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([]),
      ...overrides,
    };
  }

  beforeEach(async () => {
    const mockRepo = () => ({
      createQueryBuilder: jest.fn().mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getOne: jest.fn(),
        getMany: jest.fn(),
        getRawMany: jest.fn().mockResolvedValue([]),
        delete: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        execute: jest.fn(),
      }),
      find: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockImplementation((data) => data),
      save: jest.fn(),
    });

    const setup = await setupControllerTest(UsersController, {
      additionalProviders: [
        { provide: getRepositoryToken(TrCodeEntity), useFactory: mockRepo },
        {
          provide: getRepositoryToken(TrCodeAccountEntity),
          useFactory: mockRepo,
        },
        {
          provide: getRepositoryToken(TrCodeClientEntity),
          useFactory: mockRepo,
        },
        { provide: getRepositoryToken(ClientEntity), useFactory: mockRepo },
        {
          provide: getRepositoryToken(ClientAccountEntity),
          useFactory: mockRepo,
        },
        {
          provide: ID_GENERATOR,
          useValue: { generate: jest.fn().mockResolvedValue('TCA-00000001') },
        },
      ],
    });
    controller = setup.controller;
    commandBus = setup.commandBus;
    queryBus = setup.queryBus;
    trCodeRepo = setup.module.get(getRepositoryToken(TrCodeEntity));
    trCodeClientRepo = setup.module.get(getRepositoryToken(TrCodeClientEntity));
    trCodeAccountRepo = setup.module.get(
      getRepositoryToken(TrCodeAccountEntity),
    );
    clientRepo = setup.module.get(getRepositoryToken(ClientEntity));
    clientAccountRepo = setup.module.get(
      getRepositoryToken(ClientAccountEntity),
    );
    idGenerator = setup.module.get(ID_GENERATOR);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new user', async () => {
      const dto: CreateUserDto = {
        username: 'newuser',
        password: TEST_PASSWORDS.PLAIN,
        roleId: 'ROLE-001',
        firstName: 'New',
        lastName: 'User',
        companyId: 'COMP-001',
        contactId: 'CONTACT-001',
      };

      const mockCreateResult: CreateUserResult = {
        user: mockUser,
      };

      commandBus.execute.mockResolvedValue(mockCreateResult);

      const result = await controller.create(dto);

      expect(result).toEqual({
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

      expect(commandBus.execute).toHaveBeenCalledWith(
        new CreateUserCommand(
          'newuser',
          'password123',
          'ROLE-001',
          'New',
          'User',
          'COMP-001',
          'CONTACT-001',
        ),
      );
    });

    it('should create user without password', async () => {
      const dto: CreateUserDto = {
        username: 'newuser',
        roleId: 'ROLE-001',
        firstName: 'New',
        lastName: 'User',
        companyId: 'COMP-001',
      };

      const mockCreateResult: CreateUserResult = {
        user: mockUser,
      };

      commandBus.execute.mockResolvedValue(mockCreateResult);

      await controller.create(dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          password: undefined,
        }),
      );
    });

    it('should create user without roleId', async () => {
      const dto: CreateUserDto = {
        username: 'newuser',
        password: TEST_PASSWORDS.PLAIN,
        firstName: 'New',
        lastName: 'User',
        companyId: 'COMP-001',
      };

      const mockCreateResult: CreateUserResult = {
        user: mockUser,
      };

      commandBus.execute.mockResolvedValue(mockCreateResult);

      await controller.create(dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          roleId: undefined,
        }),
      );
    });

    it('should create user without firstName and lastName', async () => {
      const dto: CreateUserDto = {
        username: 'newuser',
        password: TEST_PASSWORDS.PLAIN,
        roleId: 'ROLE-001',
        companyId: 'COMP-001',
      };

      const mockCreateResult: CreateUserResult = {
        user: mockUser,
      };

      commandBus.execute.mockResolvedValue(mockCreateResult);

      await controller.create(dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          firstName: undefined,
          lastName: undefined,
        }),
      );
    });

    it('should create user without contactId', async () => {
      const dto: CreateUserDto = {
        username: 'newuser',
        password: TEST_PASSWORDS.PLAIN,
        roleId: 'ROLE-001',
        firstName: 'New',
        lastName: 'User',
        companyId: 'COMP-001',
      };

      const mockCreateResult: CreateUserResult = {
        user: mockUser,
      };

      commandBus.execute.mockResolvedValue(mockCreateResult);

      await controller.create(dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          contactId: undefined,
        }),
      );
    });

    it('should throw validation error when username is too short', async () => {
      const dto: CreateUserDto = {
        username: 'ab',
        password: TEST_PASSWORDS.PLAIN,
        roleId: 'ROLE-001',
        companyId: 'COMP-001',
      };

      await expect(controller.create(dto)).rejects.toThrow();
    });

    it('should throw validation error when username is empty', async () => {
      const dto: CreateUserDto = {
        username: '',
        password: TEST_PASSWORDS.PLAIN,
        roleId: 'ROLE-001',
        companyId: 'COMP-001',
      };

      await expect(controller.create(dto)).rejects.toThrow();
    });

    it('should throw validation error when password is too short', async () => {
      const dto: CreateUserDto = {
        username: 'newuser',
        password: TEST_PASSWORDS.INVALID_SHORT,
        roleId: 'ROLE-001',
        companyId: 'COMP-001',
      };

      await expect(controller.create(dto)).rejects.toThrow();
    });

    it('should throw validation error when companyId is empty', async () => {
      const dto: CreateUserDto = {
        username: 'newuser',
        password: TEST_PASSWORDS.PLAIN,
        roleId: 'ROLE-001',
        companyId: '',
      };

      await expect(controller.create(dto)).rejects.toThrow();
    });

    it('should propagate handler errors', async () => {
      const dto: CreateUserDto = {
        username: 'existinguser',
        password: TEST_PASSWORDS.PLAIN,
        roleId: 'ROLE-001',
        companyId: 'COMP-001',
      };

      commandBus.execute.mockRejectedValue(
        new Error('Username already exists'),
      );

      await expect(controller.create(dto)).rejects.toThrow(
        'Username already exists',
      );
    });
  });

  describe('findAll', () => {
    it('should return all users with default pagination', async () => {
      const query: QueryUsersDto = {};

      const mockResults: GetUsersResult = [mockUserWithRelations];

      queryBus.execute.mockResolvedValue(mockResults);

      const result = await controller.findAll(query);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        id: mockUser.id,
        username: mockUser.username,
        roleId: mockUser.roleId,
        firstName: mockUser.firstName,
        lastName: mockUser.lastName,
        companyId: mockUser.companyId,
        contactId: mockUser.contactId,
        createdAt: mockUser.createdAt,
        updatedAt: mockUser.updatedAt,
        agent: undefined,
        client: undefined,
        account: undefined,
      });

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetUsersQuery({ page: 1, limit: 10 }, null, null),
      );
    });

    it('should return all users with custom pagination', async () => {
      const query: QueryUsersDto = {
        page: 2,
        limit: 20,
      };

      const mockResults: GetUsersResult = [mockUserWithRelations];

      queryBus.execute.mockResolvedValue(mockResults);

      await controller.findAll(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetUsersQuery({ page: 2, limit: 20 }, null, null),
      );
    });

    it('should filter users by role', async () => {
      const query: QueryUsersDto = {
        role: 'admin',
      };

      const mockResults: GetUsersResult = [mockUserWithRelations];

      queryBus.execute.mockResolvedValue(mockResults);

      await controller.findAll(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetUsersQuery({ page: 1, limit: 10 }, { role: 'admin' }, null),
      );
    });

    it('should sort users by orderBy', async () => {
      const query: QueryUsersDto = {
        orderBy: 'username',
        order: 'ASC',
      };

      const mockResults: GetUsersResult = [mockUserWithRelations];

      queryBus.execute.mockResolvedValue(mockResults);

      await controller.findAll(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetUsersQuery({ page: 1, limit: 10 }, null, [
          { orderBy: 'username', order: 'ASC' },
        ]),
      );
    });

    it('should use default orderBy and order when not provided', async () => {
      const query: QueryUsersDto = {};

      const mockResults: GetUsersResult = [mockUserWithRelations];

      queryBus.execute.mockResolvedValue(mockResults);

      await controller.findAll(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetUsersQuery({ page: 1, limit: 10 }, null, null),
      );
    });

    it('should return empty array when no users found', async () => {
      const query: QueryUsersDto = {};

      queryBus.execute.mockResolvedValue([]);

      const result = await controller.findAll(query);

      expect(result).toEqual([]);
    });

    it('should propagate query errors', async () => {
      const query: QueryUsersDto = {};

      queryBus.execute.mockRejectedValue(new Error('Database error'));

      await expect(controller.findAll(query)).rejects.toThrow('Database error');
    });
  });

  describe('findOne', () => {
    it('should return a user by id', async () => {
      const id = 'USR-00000001';

      const mockResult: GetUserResult = mockUserWithRelations;

      queryBus.execute.mockResolvedValue(mockResult);

      const result = await controller.findOne(id);

      expect(result).toEqual({
        id: mockUser.id,
        username: mockUser.username,
        roleId: mockUser.roleId,
        firstName: mockUser.firstName,
        lastName: mockUser.lastName,
        companyId: mockUser.companyId,
        contactId: mockUser.contactId,
        createdAt: mockUser.createdAt,
        updatedAt: mockUser.updatedAt,
        agent: undefined,
        client: undefined,
        account: undefined,
      });

      expect(queryBus.execute).toHaveBeenCalledWith(new GetUserQuery(id));
    });

    it('should return null when user not found', async () => {
      const id = 'NONEXISTENT';

      queryBus.execute.mockResolvedValue(null);

      const result = await controller.findOne(id);

      expect(result).toBeNull();

      expect(queryBus.execute).toHaveBeenCalledWith(new GetUserQuery(id));
    });

    it('should include agent relation when present', async () => {
      const id = 'USR-00000001';

      const mockResultWithAgent: GetUserResult = {
        ...mockUserWithRelations,
        agent: mockAgent,
      };

      queryBus.execute.mockResolvedValue(mockResultWithAgent);

      const result = await controller.findOne(id);

      expect(result?.agent).toEqual(mockAgent);
    });

    it('should include client relation when present', async () => {
      const id = 'USR-00000001';

      const mockResultWithClient: GetUserResult = {
        ...mockUserWithRelations,
        client: mockClient,
      };

      queryBus.execute.mockResolvedValue(mockResultWithClient);

      const result = await controller.findOne(id);

      expect(result?.client).toEqual(mockClient);
    });

    it('should include account relation when present', async () => {
      const id = 'USR-00000001';

      queryBus.execute.mockResolvedValue({
        ...mockUserWithRelations,
        account: mockAccount,
      });

      const result = await controller.findOne(id);

      expect(result?.account).toEqual(mockAccount);
    });

    it('should propagate query errors', async () => {
      const id = 'USR-00000001';

      queryBus.execute.mockRejectedValue(new Error('Database error'));

      await expect(controller.findOne(id)).rejects.toThrow('Database error');
    });
  });

  describe('update', () => {
    it('should update a user', async () => {
      const id = 'USR-00000001';
      const dto: UpdateUserDto = {
        username: 'updateduser',
        password: TEST_PASSWORDS.NEW,
        roleId: 'ROLE-002',
        firstName: 'Updated',
        lastName: 'User',
      };

      const mockUpdateResult: UpdateUserResult = {
        user: mockUser,
      };

      commandBus.execute.mockResolvedValue(mockUpdateResult);

      const result = await controller.update(id, dto);

      expect(result).toEqual({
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

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateUserCommand(
          id,
          'updateduser',
          'newpassword123',
          'ROLE-002',
          'Updated',
          'User',
        ),
      );
    });

    it('should update user with only username', async () => {
      const id = 'USR-00000001';
      const dto: UpdateUserDto = {
        username: 'updateduser',
      };

      const mockUpdateResult: UpdateUserResult = {
        user: mockUser,
      };

      commandBus.execute.mockResolvedValue(mockUpdateResult);

      await controller.update(id, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          username: 'updateduser',
          password: undefined,
          roleId: undefined,
          firstName: undefined,
          lastName: undefined,
        }),
      );
    });

    it('should update user with only password', async () => {
      const id = 'USR-00000001';
      const dto: UpdateUserDto = {
        password: TEST_PASSWORDS.NEW,
      };

      const mockUpdateResult: UpdateUserResult = {
        user: mockUser,
      };

      commandBus.execute.mockResolvedValue(mockUpdateResult);

      await controller.update(id, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          username: undefined,
          password: TEST_PASSWORDS.NEW,
          roleId: undefined,
          firstName: undefined,
          lastName: undefined,
        }),
      );
    });

    it('should update user with only roleId', async () => {
      const id = 'USR-00000001';
      const dto: UpdateUserDto = {
        roleId: 'ROLE-002',
      };

      const mockUpdateResult: UpdateUserResult = {
        user: mockUser,
      };

      commandBus.execute.mockResolvedValue(mockUpdateResult);

      await controller.update(id, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          username: undefined,
          password: undefined,
          roleId: 'ROLE-002',
          firstName: undefined,
          lastName: undefined,
        }),
      );
    });

    it('should update user with only firstName', async () => {
      const id = 'USR-00000001';
      const dto: UpdateUserDto = {
        firstName: 'Updated',
      };

      const mockUpdateResult: UpdateUserResult = {
        user: mockUser,
      };

      commandBus.execute.mockResolvedValue(mockUpdateResult);

      await controller.update(id, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          firstName: 'Updated',
          lastName: undefined,
          username: undefined,
          password: undefined,
          roleId: undefined,
        }),
      );
    });

    it('should update user with only lastName', async () => {
      const id = 'USR-00000001';
      const dto: UpdateUserDto = {
        lastName: 'User',
      };

      const mockUpdateResult: UpdateUserResult = {
        user: mockUser,
      };

      commandBus.execute.mockResolvedValue(mockUpdateResult);

      await controller.update(id, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          lastName: 'User',
          firstName: undefined,
          username: undefined,
          password: undefined,
          roleId: undefined,
        }),
      );
    });

    it('should update user with empty dto', async () => {
      const id = 'USR-00000001';
      const dto: UpdateUserDto = {};

      const mockUpdateResult: UpdateUserResult = {
        user: mockUser,
      };

      commandBus.execute.mockResolvedValue(mockUpdateResult);

      await controller.update(id, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateUserCommand(
          id,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
        ),
      );
    });

    it('should throw validation error when username is too short', async () => {
      const id = 'USR-00000001';
      const dto: UpdateUserDto = {
        username: 'ab',
      };

      await expect(controller.update(id, dto)).rejects.toThrow();
    });

    it('should throw validation error when password is too short', async () => {
      const id = 'USR-00000001';
      const dto: UpdateUserDto = {
        password: TEST_PASSWORDS.INVALID_SHORT,
      };

      await expect(controller.update(id, dto)).rejects.toThrow();
    });

    it('should propagate handler errors', async () => {
      const id = 'USR-00000001';
      const dto: UpdateUserDto = {
        username: 'existinguser',
      };

      commandBus.execute.mockRejectedValue(
        new Error('Username already exists'),
      );

      await expect(controller.update(id, dto)).rejects.toThrow(
        'Username already exists',
      );
    });
  });

  describe('remove', () => {
    it('should delete a user', async () => {
      const id = 'USR-00000001';

      commandBus.execute.mockResolvedValue(undefined);

      await controller.remove(id);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new DeleteUserCommand(id),
      );
    });

    it('should propagate handler errors', async () => {
      const id = 'USR-00000001';

      commandBus.execute.mockRejectedValue(new Error('User not found'));

      await expect(controller.remove(id)).rejects.toThrow('User not found');
    });
  });

  describe('toUserResponse', () => {
    it('should correctly map User entity to UserResponseDto', async () => {
      const dto: CreateUserDto = {
        username: 'newuser',
        password: TEST_PASSWORDS.PLAIN,
        roleId: 'ROLE-001',
        firstName: 'New',
        lastName: 'User',
        companyId: 'COMP-001',
      };

      const mockCreateResult: CreateUserResult = {
        user: mockUser,
      };

      commandBus.execute.mockResolvedValue(mockCreateResult);

      const result = await controller.create(dto);

      expect(result).toMatchObject({
        id: 'USR-00000001',
        username: 'testuser',
        roleId: 'ROLE-001',
        firstName: 'Test',
        lastName: 'User',
        companyId: 'COMP-001',
      });
      expect(result).toHaveProperty('createdAt');
      expect(result).toHaveProperty('updatedAt');
    });
  });

  describe('exportUsers', () => {
    it('should export users as CSV with default format', async () => {
      const filterQuery: QueryUsersDto = {};

      const mockExportResult: ExportUsersResult = {
        data: 'username,firstName,lastName\ntestuser,Test,User',
        filename: 'users-export.csv',
        contentType: 'text/csv',
      };

      queryBus.execute.mockResolvedValue(mockExportResult);

      const mockRes = {
        setHeader: jest.fn(),
        send: jest.fn(),
      } as any;

      await controller.exportUsers(filterQuery, mockRes);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new ExportUsersQuery('csv', { role: undefined }),
      );
      expect(mockRes.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'text/csv',
      );
      expect(mockRes.setHeader).toHaveBeenCalledWith(
        'Content-Disposition',
        'attachment; filename="users-export.csv"',
      );
      expect(mockRes.send).toHaveBeenCalledWith(mockExportResult.data);
    });

    it('should export users as JSON when format specified', async () => {
      const filterQuery: QueryUsersDto = { format: 'json' as any };

      const mockExportResult: ExportUsersResult = {
        data: '[{"username":"testuser"}]',
        filename: 'users-export.json',
        contentType: 'application/json',
      };

      queryBus.execute.mockResolvedValue(mockExportResult);

      const mockRes = {
        setHeader: jest.fn(),
        send: jest.fn(),
      } as any;

      await controller.exportUsers(filterQuery, mockRes);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new ExportUsersQuery('json', { role: undefined }),
      );
      expect(mockRes.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'application/json',
      );
    });

    it('should pass role filter to export query', async () => {
      const filterQuery: QueryUsersDto = { role: 'admin' };

      const mockExportResult: ExportUsersResult = {
        data: '',
        filename: 'users-export.csv',
        contentType: 'text/csv',
      };

      queryBus.execute.mockResolvedValue(mockExportResult);

      const mockRes = {
        setHeader: jest.fn(),
        send: jest.fn(),
      } as any;

      await controller.exportUsers(filterQuery, mockRes);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new ExportUsersQuery('csv', { role: 'admin' }),
      );
    });

    it('should propagate query errors', async () => {
      const filterQuery: QueryUsersDto = {};

      queryBus.execute.mockRejectedValue(new Error('Export failed'));

      const mockRes = {
        setHeader: jest.fn(),
        send: jest.fn(),
      } as any;

      await expect(
        controller.exportUsers(filterQuery, mockRes),
      ).rejects.toThrow('Export failed');
    });
  });

  describe('bulkImport', () => {
    it('should import users from JSON file', async () => {
      const users = [
        {
          username: 'user1',
          companyId: 'COMP-001',
          password: TEST_PASSWORDS.PLAIN,
        },
        {
          username: 'user2',
          companyId: 'COMP-001',
          password: TEST_PASSWORDS.PLAIN_ALT,
        },
      ];

      const file = {
        buffer: Buffer.from(JSON.stringify(users)),
        mimetype: 'application/json',
        originalname: 'users.json',
      } as Express.Multer.File;

      const dto = { mode: 'create' as const };

      const mockResult: BulkImportUsersResult = {
        total: 2,
        created: 2,
        updated: 0,
        failed: 0,
        errors: [],
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.bulkImport(file, dto);

      expect(result).toEqual({
        total: 2,
        created: 2,
        updated: 0,
        failed: 0,
        errors: [],
      });
      expect(commandBus.execute).toHaveBeenCalledWith(
        new BulkImportUsersCommand(users, 'create'),
      );
    });

    it('should import users from CSV file', async () => {
      const csvContent =
        'username,companyId,password\nuser1,COMP-001,pass123\nuser2,COMP-001,pass456';

      const file = {
        buffer: Buffer.from(csvContent),
        mimetype: 'text/csv',
        originalname: 'users.csv',
      } as Express.Multer.File;

      const dto = { mode: 'create' as const };

      const mockResult: BulkImportUsersResult = {
        total: 2,
        created: 2,
        updated: 0,
        failed: 0,
        errors: [],
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.bulkImport(file, dto);

      expect(result).toEqual({
        total: 2,
        created: 2,
        updated: 0,
        failed: 0,
        errors: [],
      });
      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          mode: 'create',
        }),
      );
      // Verify parsed users have correct fields
      const calledCommand = commandBus.execute.mock
        .calls[0][0] as BulkImportUsersCommand;
      expect(calledCommand.users).toHaveLength(2);
      expect(calledCommand.users[0]).toEqual(
        expect.objectContaining({ username: 'user1', companyId: 'COMP-001' }),
      );
    });

    it('should use default mode when not provided', async () => {
      const file = {
        buffer: Buffer.from(
          JSON.stringify([{ username: 'user1', companyId: 'COMP-001' }]),
        ),
        mimetype: 'application/json',
        originalname: 'users.json',
      } as Express.Multer.File;

      const dto = {};

      const mockResult: BulkImportUsersResult = {
        total: 1,
        created: 1,
        updated: 0,
        failed: 0,
        errors: [],
      };

      commandBus.execute.mockResolvedValue(mockResult);

      await controller.bulkImport(file, dto as any);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          mode: 'create',
        }),
      );
    });

    it('should use upsert mode when specified', async () => {
      const file = {
        buffer: Buffer.from(
          JSON.stringify([{ username: 'user1', companyId: 'COMP-001' }]),
        ),
        mimetype: 'application/json',
        originalname: 'users.json',
      } as Express.Multer.File;

      const dto = { mode: 'upsert' as const };

      const mockResult: BulkImportUsersResult = {
        total: 1,
        created: 0,
        updated: 1,
        failed: 0,
        errors: [],
      };

      commandBus.execute.mockResolvedValue(mockResult);

      await controller.bulkImport(file, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new BulkImportUsersCommand(
          [{ username: 'user1', companyId: 'COMP-001' }],
          'upsert',
        ),
      );
    });

    it('should return errors from failed imports', async () => {
      const file = {
        buffer: Buffer.from(
          JSON.stringify([{ username: '', companyId: 'COMP-001' }]),
        ),
        mimetype: 'application/json',
        originalname: 'users.json',
      } as Express.Multer.File;

      const dto = { mode: 'create' as const };

      const mockResult: BulkImportUsersResult = {
        total: 1,
        created: 0,
        updated: 0,
        failed: 1,
        errors: [
          { row: 1, field: 'username', message: 'username is required' },
        ],
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.bulkImport(file, dto);

      expect(result.failed).toBe(1);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toEqual({
        row: 1,
        field: 'username',
        message: 'username is required',
      });
    });

    it('should return empty array for CSV with only headers', async () => {
      const csvContent = 'username,companyId';

      const file = {
        buffer: Buffer.from(csvContent),
        mimetype: 'text/csv',
        originalname: 'users.csv',
      } as Express.Multer.File;

      const dto = { mode: 'create' as const };

      const mockResult: BulkImportUsersResult = {
        total: 0,
        created: 0,
        updated: 0,
        failed: 0,
        errors: [],
      };

      commandBus.execute.mockResolvedValue(mockResult);

      await controller.bulkImport(file, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new BulkImportUsersCommand([], 'create'),
      );
    });

    it('should detect JSON file by extension when mimetype is generic', async () => {
      const file = {
        buffer: Buffer.from(
          JSON.stringify([{ username: 'user1', companyId: 'COMP-001' }]),
        ),
        mimetype: 'application/octet-stream',
        originalname: 'users.json',
      } as Express.Multer.File;

      const dto = { mode: 'create' as const };

      const mockResult: BulkImportUsersResult = {
        total: 1,
        created: 1,
        updated: 0,
        failed: 0,
        errors: [],
      };

      commandBus.execute.mockResolvedValue(mockResult);

      await controller.bulkImport(file, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new BulkImportUsersCommand(
          [{ username: 'user1', companyId: 'COMP-001' }],
          'create',
        ),
      );
    });

    it('should propagate handler errors', async () => {
      const file = {
        buffer: Buffer.from(
          JSON.stringify([{ username: 'user1', companyId: 'COMP-001' }]),
        ),
        mimetype: 'application/json',
        originalname: 'users.json',
      } as Express.Multer.File;

      const dto = { mode: 'create' as const };

      commandBus.execute.mockRejectedValue(new Error('Import failed'));

      await expect(controller.bulkImport(file, dto)).rejects.toThrow(
        'Import failed',
      );
    });
  });

  describe('toUserResponseWithRelations', () => {
    it('should include all relations when present', async () => {
      const id = 'USR-00000001';

      const mockResultWithAllRelations: GetUserResult = {
        user: mockUser,
        agent: mockAgent,
        client: mockClient,
        account: mockAccount,
      };

      queryBus.execute.mockResolvedValue(mockResultWithAllRelations);

      const result = await controller.findOne(id);

      expect(result?.agent).toEqual(mockAgent);
      expect(result?.client).toEqual(mockClient);
      expect(result?.account).toEqual(mockAccount);
    });

    it('should return undefined for missing relations', async () => {
      const query: QueryUsersDto = {};

      const mockResults: GetUsersResult = [mockUserWithRelations];

      queryBus.execute.mockResolvedValue(mockResults);

      const result = await controller.findAll(query);

      expect(result[0].agent).toBeUndefined();
      expect(result[0].client).toBeUndefined();
      expect(result[0].account).toBeUndefined();
    });
  });

  describe('getManagedClients', () => {
    it('should delegate to queryBus with GetManagedClientsQuery', async () => {
      const userId = 'USR-00000001';
      const mockResult = [
        { clientId: 'CLIENT-001', clientName: 'Test Client' },
      ];

      queryBus.execute.mockResolvedValue(mockResult);

      const result = await controller.getManagedClients(userId);

      expect(result).toEqual(mockResult);
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetManagedClientsQuery(userId),
      );
    });

    it('should return empty array when no managed clients', async () => {
      const userId = 'USR-00000001';

      queryBus.execute.mockResolvedValue([]);

      const result = await controller.getManagedClients(userId);

      expect(result).toEqual([]);
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetManagedClientsQuery(userId),
      );
    });

    it('should propagate query errors', async () => {
      const userId = 'USR-00000001';

      queryBus.execute.mockRejectedValue(new Error('Database error'));

      await expect(controller.getManagedClients(userId)).rejects.toThrow(
        'Database error',
      );
    });
  });

  describe('getAssignableClients', () => {
    it('should return assignable clients without search filter', async () => {
      const userId = 'USR-00000001';
      const mockClients = [
        {
          userId: 'USR-002',
          username: 'client1',
          firstName: 'A',
          lastName: 'B',
        },
      ];

      const qb = trCodeClientRepo.createQueryBuilder();
      qb.getRawMany.mockResolvedValue([]);

      const managerQb = createManagerQb({
        getRawMany: jest.fn().mockResolvedValue(mockClients),
      });
      clientRepo.manager = {
        createQueryBuilder: jest.fn().mockReturnValue(managerQb),
      };

      const result = await controller.getAssignableClients(userId);

      expect(result).toEqual(mockClients);
      expect(trCodeClientRepo.createQueryBuilder).toHaveBeenCalled();
    });

    it('should apply search filter when provided', async () => {
      const userId = 'USR-00000001';
      const search = 'john';

      const qb = trCodeClientRepo.createQueryBuilder();
      qb.getRawMany.mockResolvedValue([]);

      const managerQb = createManagerQb();
      clientRepo.manager = {
        createQueryBuilder: jest.fn().mockReturnValue(managerQb),
      };

      await controller.getAssignableClients(userId, search);

      expect(managerQb.andWhere).toHaveBeenCalledWith(
        'u.username ILIKE :search',
        { search: '%john%' },
      );
    });

    it('should exclude already-managed user IDs', async () => {
      const userId = 'USR-00000001';

      const qb = trCodeClientRepo.createQueryBuilder();
      qb.getRawMany.mockResolvedValue([
        { userId: 'USR-002' },
        { userId: 'USR-003' },
      ]);

      const managerQb = createManagerQb();
      clientRepo.manager = {
        createQueryBuilder: jest.fn().mockReturnValue(managerQb),
      };

      await controller.getAssignableClients(userId);

      expect(managerQb.andWhere).toHaveBeenCalledWith(
        'u.id NOT IN (:...managedUserIds)',
        { managedUserIds: ['USR-002', 'USR-003'] },
      );
    });

    it('should not exclude managed IDs when none exist', async () => {
      const userId = 'USR-00000001';

      const qb = trCodeClientRepo.createQueryBuilder();
      qb.getRawMany.mockResolvedValue([]);

      const managerQb = createManagerQb();
      clientRepo.manager = {
        createQueryBuilder: jest.fn().mockReturnValue(managerQb),
      };

      await controller.getAssignableClients(userId);

      expect(managerQb.andWhere).not.toHaveBeenCalledWith(
        'u.id NOT IN (:...managedUserIds)',
        expect.anything(),
      );
    });
  });

  describe('assignManagedClient', () => {
    let trCodeQb: any;

    beforeEach(() => {
      trCodeQb = trCodeRepo.createQueryBuilder();
      trCodeQb.getOne.mockResolvedValue({
        id: 'TRC-00000001',
        agentId: 'AGENT-001',
        code: 'TR001',
        status: 'active',
      });

      clientRepo.findOne = jest
        .fn()
        .mockResolvedValue({ id: 'CLIENT-001', userId: 'USR-002' });

      clientAccountRepo.find.mockResolvedValue([]);
      idGenerator.generate.mockResolvedValue('TCA-00000001');
      trCodeClientRepo.save.mockResolvedValue(undefined);
      trCodeAccountRepo.save.mockResolvedValue(undefined);
    });

    it('should create TrCode-Client link', async () => {
      const result = await controller.assignManagedClient('USR-001', {
        clientId: 'USR-002',
      });

      expect(result).toEqual({ success: true });
      expect(trCodeClientRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          trCodeId: 'TRC-00000001',
          clientId: 'CLIENT-001',
        }),
      );
      expect(trCodeClientRepo.save).toHaveBeenCalled();
    });

    it('should also link existing client accounts to the TR code', async () => {
      clientAccountRepo.find.mockResolvedValue([
        {
          accountId: 'ACC-001',
          clientId: 'CLIENT-001',
          account: { deletedAt: null },
        },
        {
          accountId: 'ACC-002',
          clientId: 'CLIENT-001',
          account: { deletedAt: null },
        },
      ]);

      await controller.assignManagedClient('USR-001', {
        clientId: 'USR-002',
      });

      expect(trCodeAccountRepo.create).toHaveBeenCalledTimes(2);
      expect(trCodeAccountRepo.save).toHaveBeenCalledTimes(2);
    });

    it('should skip deleted accounts when linking', async () => {
      clientAccountRepo.find.mockResolvedValue([
        {
          accountId: 'ACC-001',
          clientId: 'CLIENT-001',
          account: { deletedAt: null },
        },
        {
          accountId: 'ACC-002',
          clientId: 'CLIENT-001',
          account: { deletedAt: new Date() },
        },
      ]);

      await controller.assignManagedClient('USR-001', {
        clientId: 'USR-002',
      });

      expect(trCodeAccountRepo.create).toHaveBeenCalledTimes(1);
      expect(trCodeAccountRepo.save).toHaveBeenCalledTimes(1);
    });

    it('should handle unique constraint on TrCode-Client link gracefully', async () => {
      trCodeClientRepo.save.mockRejectedValue(
        new Error('duplicate key value violates unique constraint'),
      );

      const result = await controller.assignManagedClient('USR-001', {
        clientId: 'USR-002',
      });

      expect(result).toEqual({ success: true });
    });

    it('should handle unique constraint on TrCode-Account link gracefully', async () => {
      clientAccountRepo.find.mockResolvedValue([
        {
          accountId: 'ACC-001',
          clientId: 'CLIENT-001',
          account: { deletedAt: null },
        },
      ]);
      trCodeAccountRepo.save.mockRejectedValue(
        new Error('duplicate key value violates unique constraint'),
      );

      const result = await controller.assignManagedClient('USR-001', {
        clientId: 'USR-002',
      });

      expect(result).toEqual({ success: true });
    });
  });

  describe('removeManagedClient', () => {
    let trCodeQb: any;

    beforeEach(() => {
      trCodeQb = trCodeRepo.createQueryBuilder();
    });

    it('should return early when no active TR codes found', async () => {
      trCodeQb.getMany.mockResolvedValue([]);

      await controller.removeManagedClient('USR-001', 'CLIENT-001');

      expect(trCodeClientRepo.createQueryBuilder).toHaveBeenCalledTimes(0);
    });

    it('should delete TrCode-Client and TrCode-Account links', async () => {
      trCodeQb.getMany.mockResolvedValue([
        { id: 'TRC-001' },
        { id: 'TRC-002' },
      ]);

      const deleteQb = trCodeClientRepo.createQueryBuilder();
      const deleteAccountQb = trCodeAccountRepo.createQueryBuilder();

      clientAccountRepo.find.mockResolvedValue([
        { accountId: 'ACC-001', clientId: 'CLIENT-001' },
      ]);

      await controller.removeManagedClient('USR-001', 'CLIENT-001');

      expect(deleteQb.delete).toHaveBeenCalled();
      expect(deleteQb.execute).toHaveBeenCalled();
      expect(deleteAccountQb.delete).toHaveBeenCalled();
      expect(deleteAccountQb.execute).toHaveBeenCalled();
    });

    it('should skip account deletion when no client accounts exist', async () => {
      trCodeQb.getMany.mockResolvedValue([{ id: 'TRC-001' }]);

      const _deleteQb = trCodeClientRepo.createQueryBuilder();

      clientAccountRepo.find.mockResolvedValue([]);

      await controller.removeManagedClient('USR-001', 'CLIENT-001');

      expect(trCodeAccountRepo.createQueryBuilder).toHaveBeenCalledTimes(0);
    });
  });
});
