import { DeleteUserHandler } from '@core/application/identity/commands/delete-user/delete-user.handler';
import { DeleteUserCommand } from '@core/application/identity/commands/delete-user/delete-user.command';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import {
  UserNotFoundError,
  InvalidRoleError,
} from '@core/domain/identity/errors/identity.errors';

describe('DeleteUserHandler', () => {
  let handler: DeleteUserHandler;
  let userRepository: any;
  let agentRepository: any;
  let clientRepository: any;
  let accountRepository: any;
  let clientAccountRepository: any;
  let roleRepository: any;

  beforeEach(() => {
    userRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      remove: jest.fn(),
    };
    agentRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findByUser: jest.fn(),
      softDelete: jest.fn(),
    };
    clientRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findByUser: jest.fn(),
      softDelete: jest.fn(),
    };
    accountRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findByAgent: jest.fn(),
      softDelete: jest.fn(),
    };
    clientAccountRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findByClient: jest.fn(),
      delete: jest.fn(),
    };
    roleRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
    };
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
    it('should delete admin user without cascade', async () => {
      const adminUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'admin',
        roleId: 'admin-role',
      });
      const adminRole = TestBuilder.createRole({
        id: 'admin-role',
        name: 'ADMIN',
        userType: 'admin',
      });

      userRepository.findById.mockResolvedValue(adminUser);
      roleRepository.findById.mockResolvedValue(adminRole);
      userRepository.remove.mockResolvedValue(undefined);

      const command = new DeleteUserCommand('user-123');
      await handler.execute(command);

      expect(userRepository.findById).toHaveBeenCalledWith('user-123');
      expect(roleRepository.findById).toHaveBeenCalledWith('admin-role');
      expect(agentRepository.findByUser).not.toHaveBeenCalled();
      expect(clientRepository.findByUser).not.toHaveBeenCalled();
      expect(userRepository.remove).toHaveBeenCalledWith('user-123');
    });

    it('should delete agent user with cascade', async () => {
      const agentUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'agent',
        roleId: 'agent-role',
      });
      const agentRole = TestBuilder.createRole({
        id: 'agent-role',
        name: 'AGENT',
        userType: 'agent',
      });
      const agent = { id: 'agent-1', userId: 'user-123' };
      const accounts = [
        TestBuilder.createAccount({ id: 'acc-1' }),
        TestBuilder.createAccount({ id: 'acc-2' }),
      ];

      userRepository.findById.mockResolvedValue(agentUser);
      roleRepository.findById.mockResolvedValue(agentRole);
      agentRepository.findByUser.mockResolvedValue(agent);
      accountRepository.findByAgent.mockResolvedValue(accounts);
      accountRepository.softDelete.mockResolvedValue(undefined);
      agentRepository.softDelete.mockResolvedValue(undefined);
      userRepository.remove.mockResolvedValue(undefined);

      const command = new DeleteUserCommand('user-123');
      await handler.execute(command);

      expect(agentRepository.findByUser).toHaveBeenCalledWith('user-123');
      expect(accountRepository.findByAgent).toHaveBeenCalledWith('agent-1');
      expect(accountRepository.softDelete).toHaveBeenCalledTimes(2);
      expect(accountRepository.softDelete).toHaveBeenCalledWith('acc-1');
      expect(accountRepository.softDelete).toHaveBeenCalledWith('acc-2');
      expect(agentRepository.softDelete).toHaveBeenCalledWith('agent-1');
      expect(userRepository.remove).toHaveBeenCalledWith('user-123');
    });

    it('should delete client user with cascade', async () => {
      const clientUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'client',
        roleId: 'client-role',
      });
      const clientRole = TestBuilder.createRole({
        id: 'client-role',
        name: 'CLIENT',
        userType: 'client',
      });
      const client = { id: 'client-1', userId: 'user-123' };
      const clientAccounts = [
        { id: 'ca-1', clientId: 'client-1', accountId: 'acc-1' },
        { id: 'ca-2', clientId: 'client-1', accountId: 'acc-2' },
      ];

      userRepository.findById.mockResolvedValue(clientUser);
      roleRepository.findById.mockResolvedValue(clientRole);
      clientRepository.findByUser.mockResolvedValue(client);
      clientAccountRepository.findByClient.mockResolvedValue(clientAccounts);
      accountRepository.softDelete.mockResolvedValue(undefined);
      clientAccountRepository.delete.mockResolvedValue(undefined);
      clientRepository.softDelete.mockResolvedValue(undefined);
      userRepository.remove.mockResolvedValue(undefined);

      const command = new DeleteUserCommand('user-123');
      await handler.execute(command);

      expect(clientRepository.findByUser).toHaveBeenCalledWith('user-123');
      expect(clientAccountRepository.findByClient).toHaveBeenCalledWith(
        'client-1',
      );
      expect(accountRepository.softDelete).toHaveBeenCalledTimes(2);
      expect(clientAccountRepository.delete).toHaveBeenCalledTimes(2);
      expect(clientRepository.softDelete).toHaveBeenCalledWith('client-1');
      expect(userRepository.remove).toHaveBeenCalledWith('user-123');
    });

    it('should throw UserNotFoundError when user does not exist', async () => {
      userRepository.findById.mockResolvedValue(null);

      const command = new DeleteUserCommand('non-existent-user');

      await expect(handler.execute(command)).rejects.toThrow(UserNotFoundError);
      expect(userRepository.remove).not.toHaveBeenCalled();
    });

    it('should throw InvalidRoleError when role does not exist', async () => {
      const user = TestBuilder.createUser({
        id: 'user-123',
        roleId: 'invalid-role',
      });

      userRepository.findById.mockResolvedValue(user);
      roleRepository.findById.mockResolvedValue(null);

      const command = new DeleteUserCommand('user-123');

      await expect(handler.execute(command)).rejects.toThrow(InvalidRoleError);
      expect(userRepository.remove).not.toHaveBeenCalled();
    });

    it('should handle agent user without agent entity', async () => {
      const agentUser = TestBuilder.createUser({
        id: 'user-123',
        roleId: 'agent-role',
      });
      const agentRole = TestBuilder.createRole({
        id: 'agent-role',
        userType: 'agent',
      });

      userRepository.findById.mockResolvedValue(agentUser);
      roleRepository.findById.mockResolvedValue(agentRole);
      agentRepository.findByUser.mockResolvedValue(null);
      userRepository.remove.mockResolvedValue(undefined);

      const command = new DeleteUserCommand('user-123');
      await handler.execute(command);

      expect(agentRepository.softDelete).not.toHaveBeenCalled();
      expect(userRepository.remove).toHaveBeenCalledWith('user-123');
    });

    it('should handle client user without client entity', async () => {
      const clientUser = TestBuilder.createUser({
        id: 'user-123',
        roleId: 'client-role',
      });
      const clientRole = TestBuilder.createRole({
        id: 'client-role',
        userType: 'client',
      });

      userRepository.findById.mockResolvedValue(clientUser);
      roleRepository.findById.mockResolvedValue(clientRole);
      clientRepository.findByUser.mockResolvedValue(null);
      userRepository.remove.mockResolvedValue(undefined);

      const command = new DeleteUserCommand('user-123');
      await handler.execute(command);

      expect(clientRepository.softDelete).not.toHaveBeenCalled();
      expect(userRepository.remove).toHaveBeenCalledWith('user-123');
    });
  });
});
