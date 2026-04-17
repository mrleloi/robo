import { DeleteUserHandler } from './delete-user.handler';
import { DeleteUserCommand } from './delete-user.command';
import { UserRepositoryPort } from '../../ports/user-repository.port';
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

describe('DeleteUserHandler', () => {
  let handler: DeleteUserHandler;
  let userRepository: jest.Mocked<UserRepositoryPort>;
  let agentRepository: jest.Mocked<AgentRepository>;
  let clientRepository: jest.Mocked<ClientRepository>;
  let accountRepository: jest.Mocked<AccountRepository>;
  let clientAccountRepository: jest.Mocked<ClientAccountRepository>;
  let roleRepository: jest.Mocked<RoleRepository>;

  const mockUser = {
    id: 'USR-00000001',
    username: 'testuser',
    roleId: 'ROLE-00000001',
    email: 'test@example.com',
  };

  const mockAgentRole = {
    id: 'ROLE-00000001',
    name: 'Agent Role',
    userType: 'agent' as const,
  };

  const mockClientRole = {
    id: 'ROLE-00000002',
    name: 'Client Role',
    userType: 'client' as const,
  };

  const mockAdminRole = {
    id: 'ROLE-00000003',
    name: 'Admin Role',
    userType: 'admin' as const,
  };

  const mockAgent = {
    id: 'AGT-00000001',
    userId: 'USR-00000001',
    name: 'Test Agent',
  };

  const mockClient = {
    id: 'CLT-00000001',
    userId: 'USR-00000001',
    name: 'Test Client',
  };

  const mockAccounts = [
    { id: 'ACC-00000001', name: 'Account 1' },
    { id: 'ACC-00000002', name: 'Account 2' },
  ];

  const mockClientAccounts = [
    { id: 'CA-00000001', clientId: 'CLT-00000001', accountId: 'ACC-00000001' },
    { id: 'CA-00000002', clientId: 'CLT-00000001', accountId: 'ACC-00000002' },
  ];

  beforeEach(() => {
    userRepository = {
      findById: jest.fn(),
      findByUsername: jest.fn(),
      findByEmail: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    } as any;

    agentRepository = {
      findByUser: jest.fn(),
      softDelete: jest.fn(),
    } as any;

    clientRepository = {
      findByUser: jest.fn(),
      softDelete: jest.fn(),
    } as any;

    accountRepository = {
      findByAgent: jest.fn(),
      softDelete: jest.fn(),
    } as any;

    clientAccountRepository = {
      findByClient: jest.fn(),
      delete: jest.fn(),
    } as any;

    roleRepository = {
      findById: jest.fn(),
    } as any;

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
    it('should delete user successfully with agent role', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');

      userRepository.findById.mockResolvedValue(mockUser as any);
      roleRepository.findById.mockResolvedValue(mockAgentRole as any);
      agentRepository.findByUser.mockResolvedValue(mockAgent as any);
      accountRepository.findByAgent.mockResolvedValue(mockAccounts as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.findById).toHaveBeenCalledWith('USR-00000001');
      expect(roleRepository.findById).toHaveBeenCalledWith('ROLE-00000001');
      expect(agentRepository.findByUser).toHaveBeenCalledWith('USR-00000001');
      expect(accountRepository.findByAgent).toHaveBeenCalledWith(
        'AGT-00000001',
      );
      expect(accountRepository.softDelete).toHaveBeenCalledTimes(2);
      expect(accountRepository.softDelete).toHaveBeenCalledWith('ACC-00000001');
      expect(accountRepository.softDelete).toHaveBeenCalledWith('ACC-00000002');
      expect(agentRepository.softDelete).toHaveBeenCalledWith('AGT-00000001');
      expect(userRepository.remove).toHaveBeenCalledWith('USR-00000001');
    });

    it('should delete user successfully with client role', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');
      const userWithClientRole = { ...mockUser, roleId: 'ROLE-00000002' };

      userRepository.findById.mockResolvedValue(userWithClientRole as any);
      roleRepository.findById.mockResolvedValue(mockClientRole as any);
      clientRepository.findByUser.mockResolvedValue(mockClient as any);
      clientAccountRepository.findByClient.mockResolvedValue(
        mockClientAccounts as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.findById).toHaveBeenCalledWith('USR-00000001');
      expect(roleRepository.findById).toHaveBeenCalledWith('ROLE-00000002');
      expect(clientRepository.findByUser).toHaveBeenCalledWith('USR-00000001');
      expect(clientAccountRepository.findByClient).toHaveBeenCalledWith(
        'CLT-00000001',
      );
      expect(accountRepository.softDelete).toHaveBeenCalledTimes(2);
      expect(accountRepository.softDelete).toHaveBeenCalledWith('ACC-00000001');
      expect(accountRepository.softDelete).toHaveBeenCalledWith('ACC-00000002');
      expect(clientAccountRepository.delete).toHaveBeenCalledTimes(2);
      expect(clientAccountRepository.delete).toHaveBeenCalledWith(
        'CA-00000001',
      );
      expect(clientAccountRepository.delete).toHaveBeenCalledWith(
        'CA-00000002',
      );
      expect(clientRepository.softDelete).toHaveBeenCalledWith('CLT-00000001');
      expect(userRepository.remove).toHaveBeenCalledWith('USR-00000001');
    });

    it('should delete user successfully with admin role without cascade', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');
      const userWithAdminRole = { ...mockUser, roleId: 'ROLE-00000003' };

      userRepository.findById.mockResolvedValue(userWithAdminRole as any);
      roleRepository.findById.mockResolvedValue(mockAdminRole as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.findById).toHaveBeenCalledWith('USR-00000001');
      expect(roleRepository.findById).toHaveBeenCalledWith('ROLE-00000003');
      expect(agentRepository.findByUser).not.toHaveBeenCalled();
      expect(clientRepository.findByUser).not.toHaveBeenCalled();
      expect(accountRepository.softDelete).not.toHaveBeenCalled();
      expect(userRepository.remove).toHaveBeenCalledWith('USR-00000001');
    });

    it('should throw UserNotFoundError when user does not exist', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-NONEXISTENT');

      userRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(UserNotFoundError);
      expect(userRepository.findById).toHaveBeenCalledWith('USR-NONEXISTENT');
      expect(roleRepository.findById).not.toHaveBeenCalled();
      expect(userRepository.remove).not.toHaveBeenCalled();
    });

    it('should throw InvalidRoleError when role does not exist', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');

      userRepository.findById.mockResolvedValue(mockUser as any);
      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(InvalidRoleError);
      expect(userRepository.findById).toHaveBeenCalledWith('USR-00000001');
      expect(roleRepository.findById).toHaveBeenCalledWith('ROLE-00000001');
      expect(userRepository.remove).not.toHaveBeenCalled();
    });

    it('should handle agent user without agent entity gracefully', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');

      userRepository.findById.mockResolvedValue(mockUser as any);
      roleRepository.findById.mockResolvedValue(mockAgentRole as any);
      agentRepository.findByUser.mockResolvedValue(null);

      // Act
      await handler.execute(command);

      // Assert
      expect(agentRepository.findByUser).toHaveBeenCalledWith('USR-00000001');
      expect(accountRepository.findByAgent).not.toHaveBeenCalled();
      expect(agentRepository.softDelete).not.toHaveBeenCalled();
      expect(userRepository.remove).toHaveBeenCalledWith('USR-00000001');
    });

    it('should handle client user without client entity gracefully', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');
      const userWithClientRole = { ...mockUser, roleId: 'ROLE-00000002' };

      userRepository.findById.mockResolvedValue(userWithClientRole as any);
      roleRepository.findById.mockResolvedValue(mockClientRole as any);
      clientRepository.findByUser.mockResolvedValue(null);

      // Act
      await handler.execute(command);

      // Assert
      expect(clientRepository.findByUser).toHaveBeenCalledWith('USR-00000001');
      expect(clientAccountRepository.findByClient).not.toHaveBeenCalled();
      expect(clientRepository.softDelete).not.toHaveBeenCalled();
      expect(userRepository.remove).toHaveBeenCalledWith('USR-00000001');
    });

    it('should handle agent with no accounts', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');

      userRepository.findById.mockResolvedValue(mockUser as any);
      roleRepository.findById.mockResolvedValue(mockAgentRole as any);
      agentRepository.findByUser.mockResolvedValue(mockAgent as any);
      accountRepository.findByAgent.mockResolvedValue([]);

      // Act
      await handler.execute(command);

      // Assert
      expect(accountRepository.findByAgent).toHaveBeenCalledWith(
        'AGT-00000001',
      );
      expect(accountRepository.softDelete).not.toHaveBeenCalled();
      expect(agentRepository.softDelete).toHaveBeenCalledWith('AGT-00000001');
      expect(userRepository.remove).toHaveBeenCalledWith('USR-00000001');
    });

    it('should handle client with no client accounts', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');
      const userWithClientRole = { ...mockUser, roleId: 'ROLE-00000002' };

      userRepository.findById.mockResolvedValue(userWithClientRole as any);
      roleRepository.findById.mockResolvedValue(mockClientRole as any);
      clientRepository.findByUser.mockResolvedValue(mockClient as any);
      clientAccountRepository.findByClient.mockResolvedValue([]);

      // Act
      await handler.execute(command);

      // Assert
      expect(clientAccountRepository.findByClient).toHaveBeenCalledWith(
        'CLT-00000001',
      );
      expect(accountRepository.softDelete).not.toHaveBeenCalled();
      expect(clientAccountRepository.delete).not.toHaveBeenCalled();
      expect(clientRepository.softDelete).toHaveBeenCalledWith('CLT-00000001');
      expect(userRepository.remove).toHaveBeenCalledWith('USR-00000001');
    });

    it('should call repository methods in correct order for agent user', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');
      const callOrder: string[] = [];

      userRepository.findById.mockResolvedValue(mockUser as any);
      roleRepository.findById.mockResolvedValue(mockAgentRole as any);
      agentRepository.findByUser.mockImplementation(async () => {
        callOrder.push('findByUser');
        return mockAgent as any;
      });
      accountRepository.findByAgent.mockImplementation(async () => {
        callOrder.push('findByAgent');
        return mockAccounts as any;
      });
      accountRepository.softDelete.mockImplementation(async () => {
        callOrder.push('softDeleteAccount');
      });
      agentRepository.softDelete.mockImplementation(async () => {
        callOrder.push('softDeleteAgent');
      });
      userRepository.remove.mockImplementation(async () => {
        callOrder.push('removeUser');
      });

      // Act
      await handler.execute(command);

      // Assert
      expect(callOrder).toEqual([
        'findByUser',
        'findByAgent',
        'softDeleteAccount',
        'softDeleteAccount',
        'softDeleteAgent',
        'removeUser',
      ]);
    });

    it('should call repository methods in correct order for client user', async () => {
      // Arrange
      const command = new DeleteUserCommand('USR-00000001');
      const userWithClientRole = { ...mockUser, roleId: 'ROLE-00000002' };
      const callOrder: string[] = [];

      userRepository.findById.mockResolvedValue(userWithClientRole as any);
      roleRepository.findById.mockResolvedValue(mockClientRole as any);
      clientRepository.findByUser.mockImplementation(async () => {
        callOrder.push('findByUser');
        return mockClient as any;
      });
      clientAccountRepository.findByClient.mockImplementation(async () => {
        callOrder.push('findByClient');
        return mockClientAccounts as any;
      });
      accountRepository.softDelete.mockImplementation(async () => {
        callOrder.push('softDeleteAccount');
      });
      clientAccountRepository.delete.mockImplementation(async () => {
        callOrder.push('deleteClientAccount');
      });
      clientRepository.softDelete.mockImplementation(async () => {
        callOrder.push('softDeleteClient');
      });
      userRepository.remove.mockImplementation(async () => {
        callOrder.push('removeUser');
      });

      // Act
      await handler.execute(command);

      // Assert
      expect(callOrder).toEqual([
        'findByUser',
        'findByClient',
        'softDeleteAccount',
        'deleteClientAccount',
        'softDeleteAccount',
        'deleteClientAccount',
        'softDeleteClient',
        'removeUser',
      ]);
    });
  });
});
