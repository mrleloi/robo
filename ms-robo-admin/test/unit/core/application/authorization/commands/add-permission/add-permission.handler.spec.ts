import { AddPermissionHandler } from '@core/application/authorization/commands/add-permission/add-permission.handler';
import { AddPermissionCommand } from '@core/application/authorization/commands/add-permission/add-permission.command';
import { RoleRepository } from '@persistence/repositories/abstracts';
import {
  RoleNotFoundError,
  InvalidPermissionCodeError,
} from '@core/domain/authorization/errors';
import { createMockIdGeneratorPort } from '@test/helpers';

describe('AddPermissionHandler', () => {
  let handler: AddPermissionHandler;
  let roleRepository: jest.Mocked<RoleRepository>;
  let idGenerator: ReturnType<typeof createMockIdGeneratorPort>;

  const mockRole = {
    id: 'ROLE-00000001',
    name: 'Admin',
    description: 'Administrator role',
    isSystem: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  const mockPermission = {
    id: 'RPERM-00000001',
    roleId: 'ROLE-00000001',
    permissionCode: 'users:read',
    resource: 'users',
    action: 'read',
    scope: 'global' as const,
    createdAt: new Date(),
    updatedAt: new Date(),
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

    idGenerator = createMockIdGeneratorPort();

    handler = new AddPermissionHandler(roleRepository, idGenerator);
  });

  describe('execute', () => {
    it('should add permission to role successfully', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'users:read',
        'global',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      roleRepository.hasPermission.mockResolvedValue(false);
      idGenerator.generate.mockResolvedValue('RPERM-00000001');
      roleRepository.addPermissionToRole.mockResolvedValue(
        mockPermission as any,
      );

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.code).toBe('users:read');
      expect(result.resource).toBe('users');
      expect(result.action).toBe('read');
      expect(result.scope).toBe('global');
    });

    it('should throw RoleNotFoundError when role does not exist', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-99999999',
        'users:read',
        'global',
      );

      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(RoleNotFoundError);
      expect(roleRepository.addPermissionToRole).not.toHaveBeenCalled();
    });

    it('should throw InvalidPermissionCodeError for invalid permission code format', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'invalid_permission', // Missing colon separator
        'global',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidPermissionCodeError,
      );
      expect(roleRepository.addPermissionToRole).not.toHaveBeenCalled();
    });

    it('should throw InvalidPermissionCodeError when action is missing', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'users:', // No action after colon
        'global',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidPermissionCodeError,
      );
    });

    it('should throw InvalidPermissionCodeError when resource is missing', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        ':read', // No resource before colon
        'global',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidPermissionCodeError,
      );
    });

    it('should generate ID with RPERM prefix', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'users:write',
        'global',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      roleRepository.hasPermission.mockResolvedValue(false);
      idGenerator.generate.mockResolvedValue('RPERM-00000002');
      roleRepository.addPermissionToRole.mockResolvedValue({
        ...mockPermission,
        id: 'RPERM-00000002',
        permissionCode: 'users:write',
        action: 'write',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(idGenerator.generate).toHaveBeenCalledWith('RolePermission');
    });

    it('should call addPermissionToRole with correct data', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'accounts:delete',
        'own',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      roleRepository.hasPermission.mockResolvedValue(false);
      idGenerator.generate.mockResolvedValue('RPERM-00000003');
      roleRepository.addPermissionToRole.mockResolvedValue({
        ...mockPermission,
        id: 'RPERM-00000003',
        permissionCode: 'accounts:delete',
        resource: 'accounts',
        action: 'delete',
        scope: 'own',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.addPermissionToRole).toHaveBeenCalledWith(
        'ROLE-00000001',
        {
          id: 'RPERM-00000003',
          permissionCode: 'accounts:delete',
          resource: 'accounts',
          action: 'delete',
          scope: 'own',
        },
      );
    });

    it('should use default global scope when not specified', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'reports:read',
        // scope defaults to 'global'
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      roleRepository.hasPermission.mockResolvedValue(false);
      idGenerator.generate.mockResolvedValue('RPERM-00000004');
      roleRepository.addPermissionToRole.mockResolvedValue({
        ...mockPermission,
        permissionCode: 'reports:read',
        resource: 'reports',
        scope: 'global',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(roleRepository.addPermissionToRole).toHaveBeenCalledWith(
        'ROLE-00000001',
        expect.objectContaining({
          scope: 'global',
        }),
      );
      expect(result.scope).toBe('global');
    });

    it('should handle company scope', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'clients:read',
        'company',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      roleRepository.hasPermission.mockResolvedValue(false);
      idGenerator.generate.mockResolvedValue('RPERM-00000005');
      roleRepository.addPermissionToRole.mockResolvedValue({
        ...mockPermission,
        permissionCode: 'clients:read',
        resource: 'clients',
        action: 'read',
        scope: 'company',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.scope).toBe('company');
    });
  });
});
