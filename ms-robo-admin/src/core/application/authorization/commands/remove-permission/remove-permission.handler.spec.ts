import { RemovePermissionHandler } from './remove-permission.handler';
import { RemovePermissionCommand } from './remove-permission.command';
import { RoleRepository } from '@persistence/repositories/abstracts';
import { RoleNotFoundError } from '@core/domain/authorization/errors';

describe('RemovePermissionHandler', () => {
  let handler: RemovePermissionHandler;
  let roleRepository: jest.Mocked<RoleRepository>;

  const mockRole = {
    id: 'ROLE-00000001',
    name: 'admin',
    displayName: 'Administrator',
    description: 'Admin role',
    isSystem: false,
    userType: 'admin' as const,
    createdAt: new Date(),
    updatedAt: null,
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
      addPermissionToRole: jest.fn(),
      removePermissionFromRole: jest.fn(),
    };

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

    it('should call roleRepository.findById to verify role exists', async () => {
      // Arrange
      const command = new RemovePermissionCommand(
        'ROLE-00000001',
        'users:read',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      roleRepository.removePermissionFromRole.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.findById).toHaveBeenCalledWith('ROLE-00000001');
    });

    it('should call removePermissionFromRole with correct roleId and permissionCode', async () => {
      // Arrange
      const command = new RemovePermissionCommand(
        'ROLE-00000001',
        'accounts:write',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      roleRepository.removePermissionFromRole.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.removePermissionFromRole).toHaveBeenCalledWith(
        'ROLE-00000001',
        'accounts:write',
      );
    });

    it('should throw RoleNotFoundError when role does not exist', async () => {
      // Arrange
      const command = new RemovePermissionCommand(
        'ROLE-NONEXISTENT',
        'users:read',
      );

      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(RoleNotFoundError);
      expect(roleRepository.removePermissionFromRole).not.toHaveBeenCalled();
    });

    it('should throw RoleNotFoundError with correct identifier in message', async () => {
      // Arrange
      const command = new RemovePermissionCommand(
        'ROLE-NONEXISTENT',
        'users:read',
      );

      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        "Role with identifier 'ROLE-NONEXISTENT' not found",
      );
    });

    it('should handle different permission codes correctly', async () => {
      // Arrange
      const permissionCodes = [
        'users:read',
        'users:write',
        'accounts:manage',
        'questionnaires:delete',
        'reports:export',
      ];

      for (const permissionCode of permissionCodes) {
        const command = new RemovePermissionCommand(
          'ROLE-00000001',
          permissionCode,
        );

        roleRepository.findById.mockResolvedValue(mockRole as any);
        roleRepository.removePermissionFromRole.mockResolvedValue(undefined);

        // Act
        await handler.execute(command);

        // Assert
        expect(roleRepository.removePermissionFromRole).toHaveBeenCalledWith(
          'ROLE-00000001',
          permissionCode,
        );
      }
    });

    it('should handle different role IDs correctly', async () => {
      // Arrange
      const roleIds = ['ROLE-00000001', 'ROLE-00000002', 'ROLE-12345678'];

      for (const roleId of roleIds) {
        const command = new RemovePermissionCommand(roleId, 'users:read');

        roleRepository.findById.mockResolvedValue({
          ...mockRole,
          id: roleId,
        } as any);
        roleRepository.removePermissionFromRole.mockResolvedValue(undefined);

        // Act
        await handler.execute(command);

        // Assert
        expect(roleRepository.findById).toHaveBeenCalledWith(roleId);
        expect(roleRepository.removePermissionFromRole).toHaveBeenCalledWith(
          roleId,
          'users:read',
        );
      }
    });

    it('should propagate repository errors from findById', async () => {
      // Arrange
      const command = new RemovePermissionCommand(
        'ROLE-00000001',
        'users:read',
      );

      roleRepository.findById.mockRejectedValue(new Error('Database error'));

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow('Database error');
      expect(roleRepository.removePermissionFromRole).not.toHaveBeenCalled();
    });

    it('should propagate repository errors from removePermissionFromRole', async () => {
      // Arrange
      const command = new RemovePermissionCommand(
        'ROLE-00000001',
        'users:read',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      roleRepository.removePermissionFromRole.mockRejectedValue(
        new Error('Database error'),
      );

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow('Database error');
    });

    it('should not call removePermissionFromRole when role validation fails', async () => {
      // Arrange
      const command = new RemovePermissionCommand('ROLE-INVALID', 'users:read');

      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(RoleNotFoundError);
      expect(roleRepository.removePermissionFromRole).not.toHaveBeenCalled();
    });

    it('should call findById before removePermissionFromRole', async () => {
      // Arrange
      const command = new RemovePermissionCommand(
        'ROLE-00000001',
        'users:read',
      );

      const callOrder: string[] = [];
      roleRepository.findById.mockImplementation(async () => {
        callOrder.push('findById');
        return mockRole as any;
      });
      roleRepository.removePermissionFromRole.mockImplementation(async () => {
        callOrder.push('removePermissionFromRole');
      });

      // Act
      await handler.execute(command);

      // Assert
      expect(callOrder).toEqual(['findById', 'removePermissionFromRole']);
    });
  });
});
