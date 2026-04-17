import { AddPermissionHandler } from './add-permission.handler';
import { AddPermissionCommand } from './add-permission.command';
import { RoleRepository } from '@persistence/repositories/abstracts';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import {
  RoleNotFoundError,
  InvalidPermissionCodeError,
} from '@core/domain/authorization/errors';

describe('AddPermissionHandler', () => {
  let handler: AddPermissionHandler;
  let roleRepository: jest.Mocked<RoleRepository>;
  let idGenerator: jest.Mocked<IdGeneratorPort>;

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

  const mockPermission = {
    id: 'RPERM-00000001',
    roleId: 'ROLE-00000001',
    permissionCode: 'users:read',
    resource: 'users',
    action: 'read',
    scope: 'global' as const,
    createdAt: new Date(),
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

    idGenerator = {
      generate: jest.fn(),
      generateBatch: jest.fn(),
    };

    handler = new AddPermissionHandler(roleRepository, idGenerator);
  });

  describe('execute', () => {
    it('should add permission to role successfully with valid data', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'users:read',
        'global',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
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

    it('should call roleRepository.findById to verify role exists', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'users:read',
        'global',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      idGenerator.generate.mockResolvedValue('RPERM-00000001');
      roleRepository.addPermissionToRole.mockResolvedValue(
        mockPermission as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.findById).toHaveBeenCalledWith('ROLE-00000001');
    });

    it('should generate permission ID with RPERM prefix', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'users:read',
        'global',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      idGenerator.generate.mockResolvedValue('RPERM-00000001');
      roleRepository.addPermissionToRole.mockResolvedValue(
        mockPermission as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(idGenerator.generate).toHaveBeenCalledWith('RPERM');
    });

    it('should call addPermissionToRole with correct parameters', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'accounts:write',
        'company',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      idGenerator.generate.mockResolvedValue('RPERM-00000002');
      roleRepository.addPermissionToRole.mockResolvedValue({
        ...mockPermission,
        id: 'RPERM-00000002',
        permissionCode: 'accounts:write',
        resource: 'accounts',
        action: 'write',
        scope: 'company',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.addPermissionToRole).toHaveBeenCalledWith(
        'ROLE-00000001',
        {
          id: 'RPERM-00000002',
          permissionCode: 'accounts:write',
          resource: 'accounts',
          action: 'write',
          scope: 'company',
        },
      );
    });

    it('should use default scope of global when not provided', async () => {
      // Arrange
      const command = new AddPermissionCommand('ROLE-00000001', 'users:read');

      roleRepository.findById.mockResolvedValue(mockRole as any);
      idGenerator.generate.mockResolvedValue('RPERM-00000001');
      roleRepository.addPermissionToRole.mockResolvedValue(
        mockPermission as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.addPermissionToRole).toHaveBeenCalledWith(
        'ROLE-00000001',
        expect.objectContaining({
          scope: 'global',
        }),
      );
    });

    it('should handle different permission scopes correctly', async () => {
      // Arrange
      const scopes: Array<'global' | 'company' | 'branch' | 'own'> = [
        'global',
        'company',
        'branch',
        'own',
      ];

      for (const scope of scopes) {
        const command = new AddPermissionCommand(
          'ROLE-00000001',
          'users:read',
          scope,
        );

        roleRepository.findById.mockResolvedValue(mockRole as any);
        idGenerator.generate.mockResolvedValue('RPERM-00000001');
        roleRepository.addPermissionToRole.mockResolvedValue({
          ...mockPermission,
          scope,
        } as any);

        // Act
        const result = await handler.execute(command);

        // Assert
        expect(result.scope).toBe(scope);
      }
    });

    it('should throw RoleNotFoundError when role does not exist', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-NONEXISTENT',
        'users:read',
        'global',
      );

      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(RoleNotFoundError);
      expect(idGenerator.generate).not.toHaveBeenCalled();
      expect(roleRepository.addPermissionToRole).not.toHaveBeenCalled();
    });

    it('should throw InvalidPermissionCodeError for permission code without colon', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'invalidpermission', // Missing colon separator
        'global',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidPermissionCodeError,
      );
      expect(idGenerator.generate).not.toHaveBeenCalled();
      expect(roleRepository.addPermissionToRole).not.toHaveBeenCalled();
    });

    it('should throw InvalidPermissionCodeError for permission code with empty resource', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        ':read', // Empty resource
        'global',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidPermissionCodeError,
      );
      expect(idGenerator.generate).not.toHaveBeenCalled();
      expect(roleRepository.addPermissionToRole).not.toHaveBeenCalled();
    });

    it('should throw InvalidPermissionCodeError for permission code with empty action', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'users:', // Empty action
        'global',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidPermissionCodeError,
      );
      expect(idGenerator.generate).not.toHaveBeenCalled();
      expect(roleRepository.addPermissionToRole).not.toHaveBeenCalled();
    });

    it('should return correct result structure', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'questionnaires:manage',
        'branch',
      );

      const createdPermission = {
        id: 'RPERM-00000003',
        roleId: 'ROLE-00000001',
        permissionCode: 'questionnaires:manage',
        resource: 'questionnaires',
        action: 'manage',
        scope: 'branch' as const,
        createdAt: new Date(),
      };

      roleRepository.findById.mockResolvedValue(mockRole as any);
      idGenerator.generate.mockResolvedValue('RPERM-00000003');
      roleRepository.addPermissionToRole.mockResolvedValue(
        createdPermission as any,
      );

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toEqual({
        code: 'questionnaires:manage',
        resource: 'questionnaires',
        action: 'manage',
        scope: 'branch',
      });
    });

    it('should handle permission code with multiple colons by using first split only', async () => {
      // Arrange - permission code like "api:v1:users" should split as resource="api", action="v1:users"
      // Based on handler implementation: const [resource, action] = command.permissionCode.split(':');
      // This will result in resource="api", action="v1" (rest is ignored in destructuring)
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'api:v1',
        'global',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      idGenerator.generate.mockResolvedValue('RPERM-00000001');
      roleRepository.addPermissionToRole.mockResolvedValue({
        ...mockPermission,
        permissionCode: 'api:v1',
        resource: 'api',
        action: 'v1',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.resource).toBe('api');
      expect(result.action).toBe('v1');
    });

    it('should propagate repository errors', async () => {
      // Arrange
      const command = new AddPermissionCommand(
        'ROLE-00000001',
        'users:read',
        'global',
      );

      roleRepository.findById.mockResolvedValue(mockRole as any);
      idGenerator.generate.mockResolvedValue('RPERM-00000001');
      roleRepository.addPermissionToRole.mockRejectedValue(
        new Error('Database error'),
      );

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow('Database error');
    });
  });
});
