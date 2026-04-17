import { UpdateUserHandler } from '@core/application/identity/commands/update-user/update-user.handler';
import { UpdateUserCommand } from '@core/application/identity/commands/update-user/update-user.command';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import {
  UserNotFoundError,
  UsernameAlreadyExistsError,
  InvalidRoleError,
} from '@core/domain/identity/errors/identity.errors';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('UpdateUserHandler', () => {
  let handler: UpdateUserHandler;
  let userRepository: any;
  let passwordHasher: any;
  let roleRepository: any;

  beforeEach(() => {
    userRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      findByUsername: jest.fn(),
      update: jest.fn(),
    };
    passwordHasher = {
      hash: jest.fn(),
      compare: jest.fn(),
    };
    roleRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
    };
    handler = new UpdateUserHandler(
      userRepository,
      passwordHasher,
      roleRepository,
    );
  });

  describe('execute', () => {
    it('should update user username successfully', async () => {
      const existingUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'oldusername',
      });
      const updatedUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'newusername',
      });

      userRepository.findById.mockResolvedValue(existingUser);
      userRepository.findByUsername.mockResolvedValue(null);
      userRepository.update.mockResolvedValue(updatedUser);

      const command = new UpdateUserCommand('user-123', 'newusername');
      const result = await handler.execute(command);

      expect(userRepository.findById).toHaveBeenCalledWith('user-123');
      expect(userRepository.findByUsername).toHaveBeenCalledWith('newusername');
      expect(result.user.username).toBe('newusername');
    });

    it('should throw UserNotFoundError when user does not exist', async () => {
      userRepository.findById.mockResolvedValue(null);

      const command = new UpdateUserCommand('non-existent-user', 'newusername');

      await expect(handler.execute(command)).rejects.toThrow(UserNotFoundError);
      expect(userRepository.update).not.toHaveBeenCalled();
    });

    it('should throw UsernameAlreadyExistsError when new username is taken by another user', async () => {
      const existingUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'oldusername',
      });
      const anotherUser = TestBuilder.createUser({
        id: 'user-456',
        username: 'newusername',
      });

      userRepository.findById.mockResolvedValue(existingUser);
      userRepository.findByUsername.mockResolvedValue(anotherUser);

      const command = new UpdateUserCommand('user-123', 'newusername');

      await expect(handler.execute(command)).rejects.toThrow(
        UsernameAlreadyExistsError,
      );
      expect(userRepository.update).not.toHaveBeenCalled();
    });

    it('should allow updating to same username (no-op for username)', async () => {
      const existingUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'sameusername',
      });

      userRepository.findById.mockResolvedValue(existingUser);
      userRepository.findByUsername.mockResolvedValue(existingUser);
      userRepository.update.mockResolvedValue(existingUser);

      const command = new UpdateUserCommand('user-123', 'sameusername');
      const result = await handler.execute(command);

      expect(result.user).toBeDefined();
    });

    it('should update password when provided', async () => {
      const existingUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'testuser',
        password: TEST_PASSWORDS.OLD_HASHED,
      });
      const updatedUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'testuser',
        password: TEST_PASSWORDS.NEW_HASHED,
      });

      userRepository.findById.mockResolvedValue(existingUser);
      passwordHasher.hash.mockResolvedValue(TEST_PASSWORDS.NEW_HASHED);
      userRepository.update.mockResolvedValue(updatedUser);

      const command = new UpdateUserCommand(
        'user-123',
        undefined,
        TEST_PASSWORDS.NEW,
      );
      const result = await handler.execute(command);

      expect(passwordHasher.hash).toHaveBeenCalledWith(TEST_PASSWORDS.NEW);
      expect(result.user).toBeDefined();
    });

    it('should not rehash password when password is same as existing', async () => {
      const existingUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'testuser',
        password: TEST_PASSWORDS.EXISTING,
      });

      userRepository.findById.mockResolvedValue(existingUser);
      userRepository.update.mockResolvedValue(existingUser);

      const command = new UpdateUserCommand(
        'user-123',
        undefined,
        TEST_PASSWORDS.EXISTING, // same as current
      );
      await handler.execute(command);

      expect(passwordHasher.hash).not.toHaveBeenCalled();
    });

    it('should throw InvalidRoleError when new role does not exist', async () => {
      const existingUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'testuser',
      });

      userRepository.findById.mockResolvedValue(existingUser);
      roleRepository.findById.mockResolvedValue(null);

      const command = new UpdateUserCommand(
        'user-123',
        undefined,
        undefined,
        'non-existent-role',
      );

      await expect(handler.execute(command)).rejects.toThrow(InvalidRoleError);
      expect(userRepository.update).not.toHaveBeenCalled();
    });

    it('should update role when valid roleId is provided', async () => {
      const existingUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'testuser',
        roleId: 'old-role-id',
      });
      const newRole = TestBuilder.createRole({
        id: 'new-role-id',
        name: 'MANAGER',
      });
      const updatedUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'testuser',
        roleId: 'new-role-id',
      });

      userRepository.findById.mockResolvedValue(existingUser);
      roleRepository.findById.mockResolvedValue(newRole);
      userRepository.update.mockResolvedValue(updatedUser);

      const command = new UpdateUserCommand(
        'user-123',
        undefined,
        undefined,
        'new-role-id',
      );
      const result = await handler.execute(command);

      expect(roleRepository.findById).toHaveBeenCalledWith('new-role-id');
      expect(result.user.roleId).toBe('new-role-id');
    });

    it('should update firstName and lastName', async () => {
      const existingUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'testuser',
        firstName: 'Old',
        lastName: 'Name',
      });
      const updatedUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'testuser',
        firstName: 'New',
        lastName: 'Name',
      });

      userRepository.findById.mockResolvedValue(existingUser);
      userRepository.update.mockResolvedValue(updatedUser);

      const command = new UpdateUserCommand(
        'user-123',
        undefined,
        undefined,
        undefined,
        'New',
        'Name',
      );
      await handler.execute(command);

      expect(userRepository.update).toHaveBeenCalledWith('user-123', {
        username: undefined,
        password: undefined,
        roleId: undefined,
        firstName: 'New',
        lastName: 'Name',
      });
    });

    it('should throw UserNotFoundError when update returns null', async () => {
      const existingUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'testuser',
      });

      userRepository.findById.mockResolvedValue(existingUser);
      userRepository.update.mockResolvedValue(null);

      const command = new UpdateUserCommand('user-123', 'newusername');

      await expect(handler.execute(command)).rejects.toThrow(UserNotFoundError);
    });
  });
});
