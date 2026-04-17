import { UpdateUserHandler } from '@core/application/identity/commands/update-user/update-user.handler';
import { UpdateUserCommand } from '@core/application/identity/commands/update-user/update-user.command';
import {
  createMockUserRepository,
  createMockPasswordHasher,
  createMockRoleRepository,
} from '@test/helpers';
import {
  UserNotFoundError,
  UsernameAlreadyExistsError,
  InvalidRoleError,
} from '@core/domain/identity/errors/identity.errors';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('UpdateUserHandler', () => {
  let handler: UpdateUserHandler;
  let userRepository: ReturnType<typeof createMockUserRepository>;
  let passwordHasher: ReturnType<typeof createMockPasswordHasher>;
  let roleRepository: ReturnType<typeof createMockRoleRepository>;

  const mockUser = {
    id: 'USR-00000001',
    username: 'existinguser',
    password: TEST_PASSWORDS.HASHED,
    roleId: 'ROLE-001',
    companyId: 'COMP-001',
    firstName: 'John',
    lastName: 'Doe',
    contactId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockRole = {
    id: 'ROLE-001',
    name: 'Staff',
    description: 'Staff role',
    createdAt: new Date(),
  };

  beforeEach(() => {
    userRepository = createMockUserRepository();
    passwordHasher = createMockPasswordHasher();
    roleRepository = createMockRoleRepository();

    handler = new UpdateUserHandler(
      userRepository,
      passwordHasher,
      roleRepository as any,
    );
  });

  describe('execute', () => {
    it('should update user successfully', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        'updateduser',
        undefined,
        'ROLE-001',
        'Jane',
        'Smith',
      );

      const updatedUser = {
        ...mockUser,
        username: 'updateduser',
        firstName: 'Jane',
        lastName: 'Smith',
      };

      userRepository.findById.mockResolvedValue(mockUser as any);
      userRepository.findByUsername.mockResolvedValue(null);
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.update.mockResolvedValue(updatedUser as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.user.username).toBe('updateduser');
      expect(result.user.firstName).toBe('Jane');
      expect(result.user.lastName).toBe('Smith');
    });

    it('should hash new password when password is provided', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        undefined,
        TEST_PASSWORDS.NEW,
        undefined,
        undefined,
        undefined,
      );

      userRepository.findById.mockResolvedValue(mockUser as any);
      passwordHasher.hash.mockResolvedValue(TEST_PASSWORDS.NEW_HASHED);
      userRepository.update.mockResolvedValue({
        ...mockUser,
        password: TEST_PASSWORDS.NEW_HASHED,
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(passwordHasher.hash).toHaveBeenCalledWith(TEST_PASSWORDS.NEW);
      expect(userRepository.update).toHaveBeenCalledWith(
        'USR-00000001',
        expect.objectContaining({
          password: TEST_PASSWORDS.NEW_HASHED,
        }),
      );
    });

    it('should not hash password if same as existing', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        undefined,
        TEST_PASSWORDS.HASHED, // Same as existing
        undefined,
        undefined,
        undefined,
      );

      userRepository.findById.mockResolvedValue(mockUser as any);
      userRepository.update.mockResolvedValue(mockUser as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(passwordHasher.hash).not.toHaveBeenCalled();
    });

    it('should throw UserNotFoundError when user does not exist', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-NONEXISTENT',
        'newusername',
        undefined,
        undefined,
        undefined,
        undefined,
      );

      userRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(UserNotFoundError);
      expect(userRepository.update).not.toHaveBeenCalled();
    });

    it('should throw UsernameAlreadyExistsError when username is taken by another user', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        'takenusername',
        undefined,
        undefined,
        undefined,
        undefined,
      );

      const anotherUser = {
        ...mockUser,
        id: 'USR-00000002',
        username: 'takenusername',
      };

      userRepository.findById.mockResolvedValue(mockUser as any);
      userRepository.findByUsername.mockResolvedValue(anotherUser as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        UsernameAlreadyExistsError,
      );
      expect(userRepository.update).not.toHaveBeenCalled();
    });

    it('should allow keeping same username', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        'existinguser', // Same username
        undefined,
        undefined,
        'Updated',
        'Name',
      );

      userRepository.findById.mockResolvedValue(mockUser as any);
      userRepository.findByUsername.mockResolvedValue(mockUser as any); // Returns same user
      userRepository.update.mockResolvedValue({
        ...mockUser,
        firstName: 'Updated',
        lastName: 'Name',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.user.firstName).toBe('Updated');
      expect(userRepository.update).toHaveBeenCalled();
    });

    it('should throw InvalidRoleError when new role does not exist', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        undefined,
        undefined,
        'ROLE-NONEXISTENT',
        undefined,
        undefined,
      );

      userRepository.findById.mockResolvedValue(mockUser as any);
      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(InvalidRoleError);
      expect(userRepository.update).not.toHaveBeenCalled();
    });

    it('should update role when valid roleId is provided', async () => {
      // Arrange
      const newRole = {
        id: 'ROLE-002',
        name: 'Manager',
        description: 'Manager role',
      };
      const command = new UpdateUserCommand(
        'USR-00000001',
        undefined,
        undefined,
        'ROLE-002',
        undefined,
        undefined,
      );

      userRepository.findById.mockResolvedValue(mockUser as any);
      roleRepository.findById.mockResolvedValue(newRole as any);
      userRepository.update.mockResolvedValue({
        ...mockUser,
        roleId: 'ROLE-002',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.update).toHaveBeenCalledWith(
        'USR-00000001',
        expect.objectContaining({
          roleId: 'ROLE-002',
        }),
      );
    });

    it('should throw UserNotFoundError when update returns null', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        'newusername',
        undefined,
        undefined,
        undefined,
        undefined,
      );

      userRepository.findById.mockResolvedValue(mockUser as any);
      userRepository.findByUsername.mockResolvedValue(null);
      userRepository.update.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(UserNotFoundError);
    });

    it('should only update provided fields', async () => {
      // Arrange
      const command = new UpdateUserCommand(
        'USR-00000001',
        undefined,
        undefined,
        undefined,
        'OnlyFirstName',
        undefined,
      );

      userRepository.findById.mockResolvedValue(mockUser as any);
      userRepository.update.mockResolvedValue({
        ...mockUser,
        firstName: 'OnlyFirstName',
      } as any);

      // Act
      await handler.execute(command);

      // Assert - only provided fields should be in the payload (undefined fields filtered out)
      expect(userRepository.update).toHaveBeenCalledWith('USR-00000001', {
        firstName: 'OnlyFirstName',
      });
    });
  });
});
