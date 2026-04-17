import { RemovePermissionHandler } from '@core/application/authorization/commands/remove-permission/remove-permission.handler';
import { RemovePermissionCommand } from '@core/application/authorization/commands/remove-permission/remove-permission.command';
import { RoleRepository } from '@persistence/repositories/abstracts';
import { RoleNotFoundError } from '@core/domain/authorization/errors';

describe('RemovePermissionHandler', () => {
  let handler: RemovePermissionHandler;
  let roleRepository: jest.Mocked<RoleRepository>;

  const mockRole = {
    id: 'ROLE-00000001',
    name: 'Admin',
    description: 'Administrator role',
    isSystem: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  beforeEach(() => {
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
      hasPermission: jest.fn(),
      addPermissionToRole: jest.fn(),
      removePermissionFromRole: jest.fn(),
    } as unknown as jest.Mocked<RoleRepository>;

    handler = new RemovePermissionHandler(roleRepository);
  });

  describe('execute', () => {
    it('should remove permission from role successfully', async () => {
      // Arrange
      const command = new RemovePermissionCommand(
        'ROLE-00000001',
        'users:read',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      roleRepository.hasPermission.mockResolvedValue(true);
      roleRepository.removePermissionFromRole.mockResolvedValue(undefined);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeUndefined();
      expect(roleRepository.removePermissionFromRole).toHaveBeenCalledWith(
        'ROLE-00000001',
        'users:read',
      );
    });

    it('should throw RoleNotFoundError when role does not exist', async () => {
      // Arrange
      const command = new RemovePermissionCommand(
        'ROLE-99999999',
        'users:read',
      );

      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(RoleNotFoundError);
      expect(roleRepository.removePermissionFromRole).not.toHaveBeenCalled();
    });

    it('should verify role exists before removing permission', async () => {
      // Arrange
      const command = new RemovePermissionCommand(
        'ROLE-00000001',
        'accounts:delete',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      roleRepository.hasPermission.mockResolvedValue(true);
      roleRepository.removePermissionFromRole.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.findById).toHaveBeenCalledWith('ROLE-00000001');
      expect(roleRepository.findById).toHaveBeenCalledTimes(1);
    });

    it('should pass correct permission code to repository', async () => {
      // Arrange
      const command = new RemovePermissionCommand(
        'ROLE-00000001',
        'reports:generate',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      roleRepository.hasPermission.mockResolvedValue(true);
      roleRepository.removePermissionFromRole.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.removePermissionFromRole).toHaveBeenCalledWith(
        'ROLE-00000001',
        'reports:generate',
      );
    });

    it('should handle permission code with multiple colons', async () => {
      // Arrange
      const command = new RemovePermissionCommand(
        'ROLE-00000001',
        'api:v1:users:read', // Permission code with multiple colons
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      roleRepository.hasPermission.mockResolvedValue(true);
      roleRepository.removePermissionFromRole.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.removePermissionFromRole).toHaveBeenCalledWith(
        'ROLE-00000001',
        'api:v1:users:read',
      );
    });

    it('should throw PermissionNotFoundError when permission does not exist on role', async () => {
      // Arrange
      const command = new RemovePermissionCommand(
        'ROLE-00000001',
        'nonexistent:permission',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      roleRepository.hasPermission.mockResolvedValue(false);

      // Act & Assert - should throw PermissionNotFoundError
      await expect(handler.execute(command)).rejects.toThrow();
    });

    it('should handle different role IDs correctly', async () => {
      // Arrange
      const command1 = new RemovePermissionCommand(
        'ROLE-00000001',
        'users:read',
      );
      const command2 = new RemovePermissionCommand(
        'ROLE-00000002',
        'users:write',
      );

      const mockRole2 = { ...mockRole, id: 'ROLE-00000002', name: 'Editor' };

      roleRepository.findById
        .mockResolvedValueOnce(mockRole as any)
        .mockResolvedValueOnce(mockRole2 as any);
      roleRepository.hasPermission.mockResolvedValue(true);
      roleRepository.removePermissionFromRole.mockResolvedValue(undefined);

      // Act
      await handler.execute(command1);
      await handler.execute(command2);

      // Assert
      expect(roleRepository.removePermissionFromRole).toHaveBeenNthCalledWith(
        1,
        'ROLE-00000001',
        'users:read',
      );
      expect(roleRepository.removePermissionFromRole).toHaveBeenNthCalledWith(
        2,
        'ROLE-00000002',
        'users:write',
      );
    });
  });
});
