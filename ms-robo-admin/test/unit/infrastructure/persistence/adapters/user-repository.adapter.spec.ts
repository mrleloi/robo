import { UserRepositoryAdapter } from '@infrastructure/persistence/adapters/user-repository.adapter';
import { UserRepository } from '@persistence/repositories/abstracts/user.repository';
import { AgentRepository } from '@persistence/repositories/abstracts/organization.repository';
import {
  ClientRepository,
  AccountRepository,
} from '@persistence/repositories/abstracts/account.repository';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { LegacyUser } from '@shared/types';
import { User } from '@core/domain/identity/entities/user.entity';
import { AgentEntity } from '@persistence/entities/organization/agent.entity';
import { ClientEntity } from '@persistence/entities/account/client.entity';
import { AccountEntity } from '@persistence/entities/account/account.entity';
import { TradeSource, EntityStatus } from '@persistence/entities/enums';

// Test fixture values - not real credentials
const TEST_HASHED_PASSWORD = 'hashedpassword'; // NOSONAR
const TEST_PASSWORD = 'password123'; // NOSONAR

describe('UserRepositoryAdapter', () => {
  let adapter: UserRepositoryAdapter;
  let legacyRepository: jest.Mocked<UserRepository>;
  let agentRepository: jest.Mocked<AgentRepository>;
  let clientRepository: jest.Mocked<ClientRepository>;
  let accountRepository: jest.Mocked<AccountRepository>;
  let idGenerator: jest.Mocked<IdGeneratorPort>;

  const mockLegacyUser: LegacyUser = {
    id: 'USR001',
    username: 'testuser',
    password: TEST_HASHED_PASSWORD,
    roleId: 'ROLE001',
    firstName: 'John',
    lastName: 'Doe',
    companyId: 'COMP001',
    contactId: 'CONT001',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-02'),
    deletedAt: undefined,
  };

  const mockAgentEntity: Partial<AgentEntity> = {
    id: 'AGT001',
    name: 'Test Agent',
    shortName: 'TA',
    nric: 'S1234567A',
    tradeGroup: 'GROUP1',
    tradeSource: TradeSource.INTERNAL,
    branchId: 'BRN001',
  };

  const mockClientEntity: Partial<ClientEntity> = {
    id: 'CLT001',
    name: 'Test Client',
    shortName: 'TC',
    nric: 'S7654321B',
    gender: 'Male',
    dateOfBirth: new Date('1990-01-01'),
    status: EntityStatus.ACTIVE,
  };

  const mockAccountEntity: Partial<AccountEntity> = {
    id: 'ACC001',
    name: 'Test Account',
    accountGroupId: 'GRP001',
    status: EntityStatus.ACTIVE,
  };

  beforeEach(() => {
    legacyRepository = {
      findById: jest.fn(),
      findByIds: jest.fn(),
      findByUsername: jest.fn(),
      findByEmail: jest.fn(),
      findByContactEmail: jest.fn(),
      findManyWithPagination: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      hardDelete: jest.fn(),
      countByRoleId: jest.fn(),
    } as unknown as jest.Mocked<UserRepository>;

    agentRepository = {
      findByUser: jest.fn(),
      findById: jest.fn(),
      findByName: jest.fn(),
      findByBranch: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
    } as unknown as jest.Mocked<AgentRepository>;

    clientRepository = {
      findByUser: jest.fn(),
      findById: jest.fn(),
      findByName: jest.fn(),
      findByNric: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
    } as unknown as jest.Mocked<ClientRepository>;

    accountRepository = {
      findByAgent: jest.fn(),
      findDefaultByUserId: jest.fn(),
      findById: jest.fn(),
      findByName: jest.fn(),
      findByStatus: jest.fn(),
      isOwnedByUser: jest.fn(),
      findByUserIdWithPortfolios: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
    } as unknown as jest.Mocked<AccountRepository>;

    idGenerator = {
      generate: jest.fn(),
    } as unknown as jest.Mocked<IdGeneratorPort>;

    adapter = new UserRepositoryAdapter(
      legacyRepository,
      agentRepository,
      clientRepository,
      accountRepository,
      idGenerator,
    );
  });

  describe('findById', () => {
    it('should return a domain User when found', async () => {
      // Arrange
      legacyRepository.findById.mockResolvedValue(mockLegacyUser);

      // Act
      const result = await adapter.findById('USR001');

      // Assert
      expect(result).toBeInstanceOf(User);
      expect(result?.id).toBe('USR001');
      expect(result?.username).toBe('testuser');
      expect(legacyRepository.findById).toHaveBeenCalledWith('USR001');
    });

    it('should return null when user not found', async () => {
      // Arrange
      legacyRepository.findById.mockResolvedValue(null);

      // Act
      const result = await adapter.findById('NOTEXIST');

      // Assert
      expect(result).toBeNull();
      expect(legacyRepository.findById).toHaveBeenCalledWith('NOTEXIST');
    });
  });

  describe('findByIds', () => {
    it('should return an array of domain Users', async () => {
      // Arrange
      const users = [
        mockLegacyUser,
        { ...mockLegacyUser, id: 'USR002', username: 'user2' },
      ];
      legacyRepository.findByIds.mockResolvedValue(users);

      // Act
      const result = await adapter.findByIds(['USR001', 'USR002']);

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0]).toBeInstanceOf(User);
      expect(result[0].id).toBe('USR001');
      expect(result[1].id).toBe('USR002');
      expect(legacyRepository.findByIds).toHaveBeenCalledWith([
        'USR001',
        'USR002',
      ]);
    });

    it('should return empty array when no users found', async () => {
      // Arrange
      legacyRepository.findByIds.mockResolvedValue([]);

      // Act
      const result = await adapter.findByIds(['NOTEXIST']);

      // Assert
      expect(result).toHaveLength(0);
    });
  });

  describe('findByUsername', () => {
    it('should return a domain User when found', async () => {
      // Arrange
      legacyRepository.findByUsername.mockResolvedValue(mockLegacyUser);

      // Act
      const result = await adapter.findByUsername('testuser');

      // Assert
      expect(result).toBeInstanceOf(User);
      expect(result?.username).toBe('testuser');
      expect(legacyRepository.findByUsername).toHaveBeenCalledWith('testuser');
    });

    it('should return null when user not found by username', async () => {
      // Arrange
      legacyRepository.findByUsername.mockResolvedValue(null);

      // Act
      const result = await adapter.findByUsername('nonexistent');

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('findByEmail', () => {
    it('should return a domain User when found', async () => {
      legacyRepository.findByEmail.mockResolvedValue(mockLegacyUser);

      const result = await adapter.findByEmail('test@example.com');

      expect(result).toBeInstanceOf(User);
      expect(result?.username).toBe('testuser');
      expect(legacyRepository.findByEmail).toHaveBeenCalledWith(
        'test@example.com',
      );
    });

    it('should return null when user not found by email', async () => {
      legacyRepository.findByEmail.mockResolvedValue(null);

      const result = await adapter.findByEmail('notfound@example.com');

      expect(result).toBeNull();
    });
  });

  describe('findByContactEmail', () => {
    it('should return a domain User when found', async () => {
      // Arrange
      legacyRepository.findByContactEmail.mockResolvedValue(mockLegacyUser);

      // Act
      const result = await adapter.findByContactEmail('test@example.com');

      // Assert
      expect(result).toBeInstanceOf(User);
      expect(result?.username).toBe('testuser');
      expect(legacyRepository.findByContactEmail).toHaveBeenCalledWith(
        'test@example.com',
      );
    });

    it('should return null when user not found by contact email', async () => {
      // Arrange
      legacyRepository.findByContactEmail.mockResolvedValue(null);

      // Act
      const result = await adapter.findByContactEmail('notfound@example.com');

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('findManyWithPagination', () => {
    it('should return paginated domain Users', async () => {
      // Arrange
      legacyRepository.findManyWithPagination.mockResolvedValue([
        mockLegacyUser,
      ]);

      // Act
      const result = await adapter.findManyWithPagination({
        paginationOptions: { page: 1, limit: 10 },
      });

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]).toBeInstanceOf(User);
      expect(legacyRepository.findManyWithPagination).toHaveBeenCalled();
    });

    it('should handle filter options with role', async () => {
      // Arrange
      legacyRepository.findManyWithPagination.mockResolvedValue([
        mockLegacyUser,
      ]);

      // Act
      const result = await adapter.findManyWithPagination({
        filterOptions: { role: 'ROLE001' },
        paginationOptions: { page: 1, limit: 10 },
      });

      // Assert
      expect(result).toHaveLength(1);
      expect(legacyRepository.findManyWithPagination).toHaveBeenCalledWith(
        expect.objectContaining({
          filterOptions: expect.objectContaining({
            roles: [{ id: 'ROLE001' }],
          }),
        }),
      );
    });

    it('should handle undefined filter options', async () => {
      // Arrange
      legacyRepository.findManyWithPagination.mockResolvedValue([]);

      // Act
      const result = await adapter.findManyWithPagination({
        paginationOptions: { page: 1, limit: 10 },
      });

      // Assert
      expect(result).toHaveLength(0);
      expect(legacyRepository.findManyWithPagination).toHaveBeenCalledWith(
        expect.objectContaining({
          filterOptions: null,
        }),
      );
    });

    it('should handle empty filter options (no role)', async () => {
      // Arrange
      legacyRepository.findManyWithPagination.mockResolvedValue([]);

      // Act
      const result = await adapter.findManyWithPagination({
        filterOptions: {},
        paginationOptions: { page: 1, limit: 10 },
      });

      // Assert
      expect(result).toHaveLength(0);
      expect(legacyRepository.findManyWithPagination).toHaveBeenCalledWith(
        expect.objectContaining({
          filterOptions: expect.objectContaining({
            roles: undefined,
          }),
        }),
      );
    });
  });

  describe('findManyWithPaginationAndRelations', () => {
    it('should return users with relations loaded', async () => {
      // Arrange
      legacyRepository.findManyWithPagination.mockResolvedValue([
        mockLegacyUser,
      ]);
      legacyRepository.findById.mockResolvedValue(mockLegacyUser);
      agentRepository.findByUser.mockResolvedValue(
        mockAgentEntity as AgentEntity,
      );
      clientRepository.findByUser.mockResolvedValue(null);
      accountRepository.findByAgent.mockResolvedValue([
        mockAccountEntity as AccountEntity,
      ]);

      // Act
      const result = await adapter.findManyWithPaginationAndRelations({
        paginationOptions: { page: 1, limit: 10 },
      });

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].user).toBeInstanceOf(User);
      expect(result[0].agent).not.toBeNull();
      expect(result[0].account).not.toBeNull();
    });

    it('should handle users without relations', async () => {
      // Arrange
      legacyRepository.findManyWithPagination.mockResolvedValue([
        mockLegacyUser,
      ]);
      legacyRepository.findById.mockResolvedValue(mockLegacyUser);
      agentRepository.findByUser.mockResolvedValue(null);
      clientRepository.findByUser.mockResolvedValue(null);

      // Act
      const result = await adapter.findManyWithPaginationAndRelations({
        paginationOptions: { page: 1, limit: 10 },
      });

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].user).toBeInstanceOf(User);
      expect(result[0].agent).toBeNull();
      expect(result[0].client).toBeNull();
      expect(result[0].account).toBeNull();
    });

    it('should skip users that fail to load with relations', async () => {
      // Arrange
      legacyRepository.findManyWithPagination.mockResolvedValue([
        mockLegacyUser,
        { ...mockLegacyUser, id: 'USR002' },
      ]);
      // First user loads, second user returns null from findById
      legacyRepository.findById
        .mockResolvedValueOnce(mockLegacyUser)
        .mockResolvedValueOnce(null);
      agentRepository.findByUser.mockResolvedValue(null);
      clientRepository.findByUser.mockResolvedValue(null);

      // Act
      const result = await adapter.findManyWithPaginationAndRelations({
        paginationOptions: { page: 1, limit: 10 },
      });

      // Assert
      expect(result).toHaveLength(1);
    });
  });

  describe('create', () => {
    it('should create a new user with generated ID', async () => {
      // Arrange
      idGenerator.generate.mockResolvedValue('NEWUSR001');
      legacyRepository.create.mockResolvedValue({
        ...mockLegacyUser,
        id: 'NEWUSR001',
      });

      // Act
      const result = await adapter.create({
        username: 'newuser',
        password: TEST_PASSWORD,
        roleId: 'ROLE001',
        firstName: 'New',
        lastName: 'User',
        companyId: 'COMP001',
        contactId: 'CONT001',
      });

      // Assert
      expect(result).toBeInstanceOf(User);
      expect(result.id).toBe('NEWUSR001');
      expect(idGenerator.generate).toHaveBeenCalled();
      expect(legacyRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'NEWUSR001',
          username: 'newuser',
        }),
      );
    });
  });

  describe('update', () => {
    it('should update a user and return domain User', async () => {
      // Arrange
      const updatedLegacyUser = { ...mockLegacyUser, firstName: 'Updated' };
      legacyRepository.update.mockResolvedValue(updatedLegacyUser);

      // Act
      const result = await adapter.update('USR001', { firstName: 'Updated' });

      // Assert
      expect(result).toBeInstanceOf(User);
      expect(result?.firstName).toBe('Updated');
      expect(legacyRepository.update).toHaveBeenCalledWith('USR001', {
        firstName: 'Updated',
      });
    });

    it('should return null when user not found for update', async () => {
      // Arrange
      legacyRepository.update.mockResolvedValue(null);

      // Act
      const result = await adapter.update('NOTEXIST', { firstName: 'Updated' });

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('remove', () => {
    it('should remove a user', async () => {
      // Arrange
      legacyRepository.remove.mockResolvedValue(undefined);

      // Act
      await adapter.remove('USR001');

      // Assert
      expect(legacyRepository.remove).toHaveBeenCalledWith('USR001');
    });
  });

  describe('hardDelete', () => {
    it('should permanently delete a user', async () => {
      // Arrange
      legacyRepository.hardDelete.mockResolvedValue(undefined);

      // Act
      await adapter.hardDelete('USR001');

      // Assert
      expect(legacyRepository.hardDelete).toHaveBeenCalledWith('USR001');
    });
  });

  describe('findByIdWithRelations', () => {
    it('should return user with agent and account relations', async () => {
      // Arrange
      legacyRepository.findById.mockResolvedValue(mockLegacyUser);
      agentRepository.findByUser.mockResolvedValue(
        mockAgentEntity as AgentEntity,
      );
      clientRepository.findByUser.mockResolvedValue(null);
      accountRepository.findByAgent.mockResolvedValue([
        mockAccountEntity as AccountEntity,
      ]);

      // Act
      const result = await adapter.findByIdWithRelations('USR001');

      // Assert
      expect(result).not.toBeNull();
      expect(result?.user).toBeInstanceOf(User);
      expect(result?.agent).toEqual({
        id: 'AGT001',
        name: 'Test Agent',
        shortName: 'TA',
        nric: 'S1234567A',
        tradeGroup: 'GROUP1',
        tradeSource: TradeSource.INTERNAL,
        branchId: 'BRN001',
      });
      expect(result?.client).toBeNull();
      expect(result?.account).toEqual({
        id: 'ACC001',
        name: 'Test Account',
        accountGroupId: 'GRP001',
        status: EntityStatus.ACTIVE,
      });
    });

    it('should return user with client and default account relations', async () => {
      // Arrange
      legacyRepository.findById.mockResolvedValue(mockLegacyUser);
      agentRepository.findByUser.mockResolvedValue(null);
      clientRepository.findByUser.mockResolvedValue(
        mockClientEntity as ClientEntity,
      );
      accountRepository.findDefaultByUserId.mockResolvedValue(
        mockAccountEntity as AccountEntity,
      );

      // Act
      const result = await adapter.findByIdWithRelations('USR001');

      // Assert
      expect(result).not.toBeNull();
      expect(result?.agent).toBeNull();
      expect(result?.client).toEqual({
        id: 'CLT001',
        name: 'Test Client',
        shortName: 'TC',
        nric: 'S7654321B',
        gender: 'Male',
        dateOfBirth: new Date('1990-01-01'),
        status: EntityStatus.ACTIVE,
      });
      expect(result?.account).not.toBeNull();
    });

    it('should return user with client but no default account', async () => {
      // Arrange
      legacyRepository.findById.mockResolvedValue(mockLegacyUser);
      agentRepository.findByUser.mockResolvedValue(null);
      clientRepository.findByUser.mockResolvedValue(
        mockClientEntity as ClientEntity,
      );
      accountRepository.findDefaultByUserId.mockResolvedValue(null);

      // Act
      const result = await adapter.findByIdWithRelations('USR001');

      // Assert
      expect(result).not.toBeNull();
      expect(result?.client).not.toBeNull();
      expect(result?.account).toBeNull();
    });

    it('should return null when user not found', async () => {
      // Arrange
      legacyRepository.findById.mockResolvedValue(null);

      // Act
      const result = await adapter.findByIdWithRelations('NOTEXIST');

      // Assert
      expect(result).toBeNull();
    });

    it('should return user with agent but no accounts', async () => {
      // Arrange
      legacyRepository.findById.mockResolvedValue(mockLegacyUser);
      agentRepository.findByUser.mockResolvedValue(
        mockAgentEntity as AgentEntity,
      );
      clientRepository.findByUser.mockResolvedValue(null);
      accountRepository.findByAgent.mockResolvedValue([]);

      // Act
      const result = await adapter.findByIdWithRelations('USR001');

      // Assert
      expect(result).not.toBeNull();
      expect(result?.agent).not.toBeNull();
      expect(result?.account).toBeNull();
    });

    it('should handle client with null dateOfBirth', async () => {
      // Arrange
      const clientWithNullDob = { ...mockClientEntity, dateOfBirth: null };
      legacyRepository.findById.mockResolvedValue(mockLegacyUser);
      agentRepository.findByUser.mockResolvedValue(null);
      clientRepository.findByUser.mockResolvedValue(
        clientWithNullDob as ClientEntity,
      );
      accountRepository.findDefaultByUserId.mockResolvedValue(null);

      // Act
      const result = await adapter.findByIdWithRelations('USR001');

      // Assert
      expect(result).not.toBeNull();
      expect(result?.client?.dateOfBirth).toBeNull();
    });
  });
});
