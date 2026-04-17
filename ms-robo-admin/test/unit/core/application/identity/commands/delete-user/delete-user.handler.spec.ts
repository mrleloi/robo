import { DeleteUserHandler } from '@core/application/identity/commands/delete-user/delete-user.handler';
import { DeleteUserCommand } from '@core/application/identity/commands/delete-user/delete-user.command';
import {
  UserNotFoundError,
  InvalidRoleError,
} from '@core/domain/identity/errors/identity.errors';
import {
  AgentRepository,
  AccountRepository,
  ClientRepository,
  ClientAccountRepository,
  RoleRepository,
} from '@persistence/repositories';
import type { UserType } from '@persistence/entities/authorization/role.entity';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';
import { createMockUserRepository } from '@test/helpers';

describe('DeleteUserHandler', () => {
  let handler: DeleteUserHandler;
  let userRepository: ReturnType<typeof createMockUserRepository>;
  let agentRepository: jest.Mocked<AgentRepository>;
  let clientRepository: jest.Mocked<ClientRepository>;
  let accountRepository: jest.Mocked<AccountRepository>;
  let clientAccountRepository: jest.Mocked<ClientAccountRepository>;
  let roleRepository: jest.Mocked<RoleRepository>;

  const mockUser = {
    id: 'USR-00000001',
    username: 'testuser',
    password: TEST_PASSWORDS.NEW_HASHED,
    roleId: 'ROLE-001',
    companyId: 'COMP-001',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockAgentRole = {
    id: 'ROLE-001',
    name: 'Agent',
    userType: 'agent' as UserType,
    isSystem: false,
  };

  const mockClientRole = {
    id: 'ROLE-002',
    name: 'Client',
    userType: 'client' as UserType,
    isSystem: false,
  };

  const mockAgent = {
    id: 'AGENT-001',
    userId: 'USR-00000001',
    branchId: 'BRANCH-001',
    createdAt: new Date(),
  };

  const mockClient = {
    id: 'CLIENT-001',
    userId: 'USR-00000001',
    createdAt: new Date(),
  };

  beforeEach(() => {
    userRepository = createMockUserRepository();

    agentRepository = {
      findByUser: jest.fn(),
      softDelete: jest.fn(),
    } as unknown as jest.Mocked<AgentRepository>;

    clientRepository = {
      findByUser: jest.fn(),
      softDelete: jest.fn(),
    } as unknown as jest.Mocked<ClientRepository>;

    accountRepository = {
      findByAgent: jest.fn(),
      softDelete: jest.fn(),
    } as unknown as jest.Mocked<AccountRepository>;

    clientAccountRepository = {
      findByClient: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<ClientAccountRepository>;

    roleRepository = {
      findById: jest.fn(),
    } as unknown as jest.Mocked<RoleRepository>;

    handler = new DeleteUserHandler(
      userRepository,
      agentRepository,
      clientRepository,
      accountRepository,
      clientAccountRepository,
      roleRepository,
    );
  });

  describe('execute', () => {
    it('should delete user successfully', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');

      userRepository.findById.mockResolvedValue(mockUser as any);
      roleRepository.findById.mockResolvedValue(mockAgentRole as any);
      agentRepository.findByUser.mockResolvedValue(null);
      userRepository.remove.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.remove).toHaveBeenCalledWith('USR-00000001');
    });

    it('should throw UserNotFoundError when user does not exist', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-NONEXISTENT');

      userRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(UserNotFoundError);
      expect(userRepository.remove).not.toHaveBeenCalled();
    });

    it('should throw InvalidRoleError when role does not exist', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');

      userRepository.findById.mockResolvedValue(mockUser as any);
      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(InvalidRoleError);
      expect(userRepository.remove).not.toHaveBeenCalled();
    });

    it('should cascade delete agent entities when user is agent type', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');
      const accounts = [{ id: 'ACC-001' }, { id: 'ACC-002' }];

      userRepository.findById.mockResolvedValue(mockUser as any);
      roleRepository.findById.mockResolvedValue(mockAgentRole as any);
      agentRepository.findByUser.mockResolvedValue(mockAgent as any);
      accountRepository.findByAgent.mockResolvedValue(accounts as any);
      accountRepository.softDelete.mockResolvedValue(undefined);
      agentRepository.softDelete.mockResolvedValue(undefined);
      userRepository.remove.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(accountRepository.softDelete).toHaveBeenCalledWith('ACC-001');
      expect(accountRepository.softDelete).toHaveBeenCalledWith('ACC-002');
      expect(agentRepository.softDelete).toHaveBeenCalledWith('AGENT-001');
      expect(userRepository.remove).toHaveBeenCalledWith('USR-00000001');
    });

    it('should cascade delete client entities when user is client type', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');
      const clientAccounts = [
        { id: 'CA-001', accountId: 'ACC-001' },
        { id: 'CA-002', accountId: 'ACC-002' },
      ];
      const clientUser = {
        ...mockUser,
        roleId: 'ROLE-002',
      };

      userRepository.findById.mockResolvedValue(clientUser as any);
      roleRepository.findById.mockResolvedValue(mockClientRole as any);
      clientRepository.findByUser.mockResolvedValue(mockClient as any);
      clientAccountRepository.findByClient.mockResolvedValue(
        clientAccounts as any,
      );
      accountRepository.softDelete.mockResolvedValue(undefined);
      clientAccountRepository.delete.mockResolvedValue(undefined);
      clientRepository.softDelete.mockResolvedValue(undefined);
      userRepository.remove.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(accountRepository.softDelete).toHaveBeenCalledWith('ACC-001');
      expect(accountRepository.softDelete).toHaveBeenCalledWith('ACC-002');
      expect(clientAccountRepository.delete).toHaveBeenCalledWith('CA-001');
      expect(clientAccountRepository.delete).toHaveBeenCalledWith('CA-002');
      expect(clientRepository.softDelete).toHaveBeenCalledWith('CLIENT-001');
      expect(userRepository.remove).toHaveBeenCalledWith('USR-00000001');
    });

    it('should handle agent without associated accounts', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');

      userRepository.findById.mockResolvedValue(mockUser as any);
      roleRepository.findById.mockResolvedValue(mockAgentRole as any);
      agentRepository.findByUser.mockResolvedValue(mockAgent as any);
      accountRepository.findByAgent.mockResolvedValue([]);
      agentRepository.softDelete.mockResolvedValue(undefined);
      userRepository.remove.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(accountRepository.softDelete).not.toHaveBeenCalled();
      expect(agentRepository.softDelete).toHaveBeenCalledWith('AGENT-001');
      expect(userRepository.remove).toHaveBeenCalledWith('USR-00000001');
    });

    it('should handle client without associated accounts', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');
      const clientUser = {
        ...mockUser,
        roleId: 'ROLE-002',
      };

      userRepository.findById.mockResolvedValue(clientUser as any);
      roleRepository.findById.mockResolvedValue(mockClientRole as any);
      clientRepository.findByUser.mockResolvedValue(mockClient as any);
      clientAccountRepository.findByClient.mockResolvedValue([]);
      clientRepository.softDelete.mockResolvedValue(undefined);
      userRepository.remove.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(accountRepository.softDelete).not.toHaveBeenCalled();
      expect(clientRepository.softDelete).toHaveBeenCalledWith('CLIENT-001');
      expect(userRepository.remove).toHaveBeenCalledWith('USR-00000001');
    });

    it('should handle user without agent record when agent type', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');

      userRepository.findById.mockResolvedValue(mockUser as any);
      roleRepository.findById.mockResolvedValue(mockAgentRole as any);
      agentRepository.findByUser.mockResolvedValue(null);
      userRepository.remove.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(accountRepository.findByAgent).not.toHaveBeenCalled();
      expect(agentRepository.softDelete).not.toHaveBeenCalled();
      expect(userRepository.remove).toHaveBeenCalledWith('USR-00000001');
    });

    it('should handle user without client record when client type', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');
      const clientUser = {
        ...mockUser,
        roleId: 'ROLE-002',
      };

      userRepository.findById.mockResolvedValue(clientUser as any);
      roleRepository.findById.mockResolvedValue(mockClientRole as any);
      clientRepository.findByUser.mockResolvedValue(null);
      userRepository.remove.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(clientAccountRepository.findByClient).not.toHaveBeenCalled();
      expect(clientRepository.softDelete).not.toHaveBeenCalled();
      expect(userRepository.remove).toHaveBeenCalledWith('USR-00000001');
    });
  });
});
