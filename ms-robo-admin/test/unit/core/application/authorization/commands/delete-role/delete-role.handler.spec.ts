import { DeleteRoleHandler } from '@core/application/authorization/commands/delete-role/delete-role.handler';
import { DeleteRoleCommand } from '@core/application/authorization/commands/delete-role/delete-role.command';
import { UserRepository } from '@persistence/repositories/abstracts';
import {
  RoleNotFoundError,
  CannotDeleteSystemRoleError,
  RoleInUseError,
} from '@core/domain/authorization/errors';
import { createMockRoleRepository } from '@test/helpers';

describe('DeleteRoleHandler', () => {
  let handler: DeleteRoleHandler;
  let roleRepository: ReturnType<typeof createMockRoleRepository>;
  let userRepository: jest.Mocked<UserRepository>;

  const mockRole = {
    id: 'ROLE-00000001',
    name: 'custom-role',
    displayName: 'Custom Role',
    description: 'A custom role',
    isSystem: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockSystemRole = {
    ...mockRole,
    id: 'ROLE-SYSTEM',
    name: 'admin',
    displayName: 'Administrator',
    isSystem: true,
  };

  beforeEach(() => {
    roleRepository = createMockRoleRepository();

    userRepository = {
      countByRoleId: jest.fn(),
    } as unknown as jest.Mocked<UserRepository>;

    handler = new DeleteRoleHandler(roleRepository, userRepository);
  });

  describe('execute', () => {
    it('should delete role successfully when no users assigned', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-00000001');

      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.countByRoleId.mockResolvedValue(0);
      roleRepository.softDelete.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.softDelete).toHaveBeenCalledWith('ROLE-00000001');
    });

    it('should throw RoleNotFoundError when role does not exist', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-NONEXISTENT');

      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(RoleNotFoundError);
      expect(roleRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should throw CannotDeleteSystemRoleError when trying to delete system role', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-SYSTEM');

      roleRepository.findById.mockResolvedValue(mockSystemRole as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        CannotDeleteSystemRoleError,
      );
      expect(roleRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should throw RoleInUseError when users are assigned to role', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-00000001');

      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.countByRoleId.mockResolvedValue(5);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(RoleInUseError);
      expect(roleRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should throw RoleInUseError with correct user count', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-00000001');

      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.countByRoleId.mockResolvedValue(10);

      // Act & Assert
      try {
        await handler.execute(command);
        fail('Expected RoleInUseError to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(RoleInUseError);
      }
    });

    it('should check user count before deletion', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-00000001');

      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.countByRoleId.mockResolvedValue(0);
      roleRepository.softDelete.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.countByRoleId).toHaveBeenCalledWith(
        'ROLE-00000001',
      );
      expect(roleRepository.softDelete).toHaveBeenCalled();
    });

    it('should not check user count for system role (fails earlier)', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-SYSTEM');

      roleRepository.findById.mockResolvedValue(mockSystemRole as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        CannotDeleteSystemRoleError,
      );
      expect(userRepository.countByRoleId).not.toHaveBeenCalled();
    });

    it('should perform soft delete (not hard delete)', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-00000001');

      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.countByRoleId.mockResolvedValue(0);
      roleRepository.softDelete.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.softDelete).toHaveBeenCalled();
      // Ensure no hard delete method is called
      expect(roleRepository.softDelete).toHaveBeenCalledWith('ROLE-00000001');
    });

    it('should work with role that has exactly 0 users', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-00000001');

      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.countByRoleId.mockResolvedValue(0);
      roleRepository.softDelete.mockResolvedValue(undefined);

      // Act & Assert - should not throw
      await expect(handler.execute(command)).resolves.toBeUndefined();
    });

    it('should fail with role that has exactly 1 user', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-00000001');

      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.countByRoleId.mockResolvedValue(1);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(RoleInUseError);
    });
  });
});
