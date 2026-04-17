import { UpdateUserHandler } from './update-user.handler';
import { UpdateUserCommand } from './update-user.command';
import { UserRepositoryPort } from '../../ports/user-repository.port';
import { PasswordHasherPort } from '../../ports/password-hasher.port';
import { RoleRepository } from '@persistence/repositories';
import {
  UserNotFoundError,
  UsernameAlreadyExistsError,
  InvalidRoleError,
} from '@core/domain/identity/errors/identity.errors';
import { User } from '@core/domain/identity/entities/user.entity';

describe('UpdateUserHandler', () => {
  let handler: UpdateUserHandler;
  let userRepository: jest.Mocked<UserRepositoryPort>;
  let passwordHasher: jest.Mocked<PasswordHasherPort>;
  let roleRepository: jest.Mocked<RoleRepository>;

  const mockExistingUser = User.reconstitute({
    id: 'USR-00000001',
    username: 'testuser',
    password: 'hashedpassword123',
    keycloakSubjectId: null,
    roleId: 'ROLE-00000001',
    firstName: 'Test',
    lastName: 'User',
    companyId: 'COMP-00000001',
    contactId: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  });

  const mockUpdatedUser = User.reconstitute({
    id: 'USR-00000001',
    username: 'updateduser',
    password: 'newhashedpassword',
    keycloakSubjectId: null,
    roleId: 'ROLE-00000002',
    firstName: 'Updated',
    lastName: 'Name',
    companyId: 'COMP-00000001',
    contactId: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-02'),
  });

  const mockRole = {
    id: 'ROLE-00000002',
    name: 'Admin',
    description: 'Administrator role',
  };

  beforeEach(() => {
    userRepository = {
      findById: jest.fn(),
      findByIds: jest.fn(),
      findByUsername: jest.fn(),
      findManyWithPagination: jest.fn(),
      findManyWithPaginationAndRelations: jest.fn(),
      findByIdWithRelations: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    passwordHasher = {
      hash: jest.fn(),
      compare: jest.fn(),
    };

    roleRepository = {
      findById: jest.fn(),
      findByIdWithPermissions: jest.fn(),
      findByName: jest.fn(),
      findAll: jest.fn(),
      findAllWithPermissions: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
      getPermissionsForRole: jest.fn(),
      addPermissionToRole: jest.fn(),
      removePermissionFromRole: jest.fn(),
    } as jest.Mocked<RoleRepository>;

    handler = new UpdateUserHandler(
      userRepository,
      passwordHasher,
      roleRepository,
    );
  });

  describe('execute', () => {
    it('should update user successfully with all fields', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        'updateduser',
        'newpassword',
        'ROLE-00000002',
        'Updated',
        'Name',
      );

      userRepository.findById.mockResolvedValue(mockExistingUser);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue('newhashedpassword');
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.update.mockResolvedValue(mockUpdatedUser);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.user).toBe(mockUpdatedUser);
    });

    it('should throw UserNotFoundError when user does not exist', async () => {
      // Arrange
      const command = new UpdateUserCommand('USR-NONEXISTENT', 'updateduser');

      userRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(UserNotFoundError);
      expect(userRepository.update).not.toHaveBeenCalled();
    });

    it('should throw UsernameAlreadyExistsError when username is taken by another user', async () => {
      // Arrange
      const command = new UpdateUserCommand('USR-00000001', 'existinguser');

      const anotherUser = User.reconstitute({
        ...mockExistingUser,
        id: 'USR-00000002',
        username: 'existinguser',
      } as any);

      userRepository.findById.mockResolvedValue(mockExistingUser);
      userRepository.findByUsername.mockResolvedValue(anotherUser);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        UsernameAlreadyExistsError,
      );
      expect(userRepository.update).not.toHaveBeenCalled();
    });

    it('should allow updating when username belongs to the same user', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        'testuser', // Same username as existing
        undefined,
        undefined,
        'NewFirst',
      );

      userRepository.findById.mockResolvedValue(mockExistingUser);
      userRepository.findByUsername.mockResolvedValue(mockExistingUser); // Same user
      userRepository.update.mockResolvedValue(mockUpdatedUser);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.user).toBeDefined();
      expect(userRepository.update).toHaveBeenCalled();
    });

    it('should hash password when new password is provided', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        undefined,
        'newplainpassword',
      );

      userRepository.findById.mockResolvedValue(mockExistingUser);
      passwordHasher.hash.mockResolvedValue('newhashedpassword');
      userRepository.update.mockResolvedValue(mockUpdatedUser);

      // Act
      await handler.execute(command);

      // Assert
      expect(passwordHasher.hash).toHaveBeenCalledWith('newplainpassword');
      expect(userRepository.update).toHaveBeenCalledWith(
        'USR-00000001',
        expect.objectContaining({
          password: 'newhashedpassword',
        }),
      );
    });

    it('should not hash password when password is same as existing', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        undefined,
        'hashedpassword123', // Same as existing password
      );

      userRepository.findById.mockResolvedValue(mockExistingUser);
      userRepository.update.mockResolvedValue(mockUpdatedUser);

      // Act
      await handler.execute(command);

      // Assert
      expect(passwordHasher.hash).not.toHaveBeenCalled();
      expect(userRepository.update).toHaveBeenCalledWith(
        'USR-00000001',
        expect.objectContaining({
          password: undefined,
        }),
      );
    });

    it('should throw InvalidRoleError when role does not exist', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        undefined,
        undefined,
        'ROLE-NONEXISTENT',
      );

      userRepository.findById.mockResolvedValue(mockExistingUser);
      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(InvalidRoleError);
      expect(userRepository.update).not.toHaveBeenCalled();
    });

    it('should validate role and set roleId when valid role is provided', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        undefined,
        undefined,
        'ROLE-00000002',
      );

      userRepository.findById.mockResolvedValue(mockExistingUser);
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.update.mockResolvedValue(mockUpdatedUser);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.findById).toHaveBeenCalledWith('ROLE-00000002');
      expect(userRepository.update).toHaveBeenCalledWith(
        'USR-00000001',
        expect.objectContaining({
          roleId: 'ROLE-00000002',
        }),
      );
    });

    it('should update only username when only username is provided', async () => {
      // Arrange
      const command = new UpdateUserCommand('USR-00000001', 'newusername');

      userRepository.findById.mockResolvedValue(mockExistingUser);
      userRepository.findByUsername.mockResolvedValue(null);
      userRepository.update.mockResolvedValue(mockUpdatedUser);

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.update).toHaveBeenCalledWith('USR-00000001', {
        username: 'newusername',
        password: undefined,
        roleId: undefined,
        firstName: undefined,
        lastName: undefined,
      });
    });

    it('should update firstName and lastName', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        undefined,
        undefined,
        undefined,
        'NewFirst',
        'NewLast',
      );

      userRepository.findById.mockResolvedValue(mockExistingUser);
      userRepository.update.mockResolvedValue(mockUpdatedUser);

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.update).toHaveBeenCalledWith(
        'USR-00000001',
        expect.objectContaining({
          firstName: 'NewFirst',
          lastName: 'NewLast',
        }),
      );
    });

    it('should allow setting firstName and lastName to null', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        undefined,
        undefined,
        undefined,
        null,
        null,
      );

      userRepository.findById.mockResolvedValue(mockExistingUser);
      userRepository.update.mockResolvedValue(mockUpdatedUser);

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.update).toHaveBeenCalledWith(
        'USR-00000001',
        expect.objectContaining({
          firstName: null,
          lastName: null,
        }),
      );
    });

    it('should throw UserNotFoundError when update returns null', async () => {
      // Arrange
      const command = new UpdateUserCommand('USR-00000001', 'newusername');

      userRepository.findById.mockResolvedValue(mockExistingUser);
      userRepository.findByUsername.mockResolvedValue(null);
      userRepository.update.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(UserNotFoundError);
    });

    it('should not call findByUsername when username is not provided', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        undefined,
        undefined,
        undefined,
        'NewFirst',
      );

      userRepository.findById.mockResolvedValue(mockExistingUser);
      userRepository.update.mockResolvedValue(mockUpdatedUser);

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.findByUsername).not.toHaveBeenCalled();
    });

    it('should not call roleRepository.findById when roleId is not provided', async () => {
      // Arrange
      const command = new UpdateUserCommand('USR-00000001', 'newusername');

      userRepository.findById.mockResolvedValue(mockExistingUser);
      userRepository.findByUsername.mockResolvedValue(null);
      userRepository.update.mockResolvedValue(mockUpdatedUser);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.findById).not.toHaveBeenCalled();
    });

    it('should pass correct data to userRepository.update', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        'newuser',
        'newpass',
        'ROLE-00000002',
        'First',
        'Last',
      );

      userRepository.findById.mockResolvedValue(mockExistingUser);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue('hashedNewPass');
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.update.mockResolvedValue(mockUpdatedUser);

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.update).toHaveBeenCalledWith('USR-00000001', {
        username: 'newuser',
        password: 'hashedNewPass',
        roleId: 'ROLE-00000002',
        firstName: 'First',
        lastName: 'Last',
      });
    });

    it('should return the updated user from repository', async () => {
      // Arrange
      const command = new UpdateUserCommand('USR-00000001', 'newuser');

      userRepository.findById.mockResolvedValue(mockExistingUser);
      userRepository.findByUsername.mockResolvedValue(null);
      userRepository.update.mockResolvedValue(mockUpdatedUser);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.user).toBe(mockUpdatedUser);
      expect(result.user.username).toBe('updateduser');
    });
  });
});
