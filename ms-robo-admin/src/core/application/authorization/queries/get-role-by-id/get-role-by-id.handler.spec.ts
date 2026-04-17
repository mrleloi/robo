import { GetRoleByIdHandler } from './get-role-by-id.handler';
import { GetRoleByIdQuery } from './get-role-by-id.query';
import { RoleRepository } from '@persistence/repositories/abstracts';
import { RoleEntity } from '@persistence/entities/authorization';
import { RoleNotFoundError } from '@core/domain/authorization/errors';

describe('GetRoleByIdHandler', () => {
  let handler: GetRoleByIdHandler;
  let roleRepository: jest.Mocked<RoleRepository>;

  const mockRole = {
    id: 'ROLE-00000001',
    name: 'admin',
    displayName: 'Administrator',
    description: 'System administrator role',
    isSystem: true,
    userType: 'admin' as const,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    createdBy: null,
    updatedBy: null,
    deletedAt: null,
    deletedBy: null,
  } as unknown as RoleEntity;

  const mockRoleWithPermissions = {
    ...mockRole,
    permissions: [
      {
        id: 'RPERM-00000001',
        roleId: 'ROLE-00000001',
        permissionCode: 'users:read',
        resource: 'users',
        action: 'read',
        scope: 'global',
        createdAt: new Date('2024-01-01'),
      },
      {
        id: 'RPERM-00000002',
        roleId: 'ROLE-00000001',
        permissionCode: 'users:write',
        resource: 'users',
        action: 'write',
        scope: 'company',
        createdAt: new Date('2024-01-01'),
      },
    ],
  } as unknown as RoleEntity;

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
    } as jest.Mocked<RoleRepository>;

    handler = new GetRoleByIdHandler(roleRepository);
  });

  describe('execute', () => {
    it('should return role without permissions when includePermissions is false', async () => {
      // Arrange
      const query = new GetRoleByIdQuery('ROLE-00000001', false);
      roleRepository.findById.mockResolvedValue(mockRole);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('ROLE-00000001');
      expect(result.name).toBe('admin');
      expect(result.displayName).toBe('Administrator');
      expect(result.description).toBe('System administrator role');
      expect(result.isSystem).toBe(true);
      expect(result.permissions).toBeUndefined();
      expect(roleRepository.findById).toHaveBeenCalledWith('ROLE-00000001');
      expect(roleRepository.findByIdWithPermissions).not.toHaveBeenCalled();
    });

    it('should return role with permissions when includePermissions is true', async () => {
      // Arrange
      const query = new GetRoleByIdQuery('ROLE-00000001', true);
      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockRoleWithPermissions,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('ROLE-00000001');
      expect(result.name).toBe('admin');
      expect(result.displayName).toBe('Administrator');
      expect(result.permissions).toBeDefined();
      expect(result.permissions).toHaveLength(2);
      expect(result.permissions![0]).toEqual({
        code: 'users:read',
        resource: 'users',
        action: 'read',
        scope: 'global',
      });
      expect(result.permissions![1]).toEqual({
        code: 'users:write',
        resource: 'users',
        action: 'write',
        scope: 'company',
      });
      expect(roleRepository.findByIdWithPermissions).toHaveBeenCalledWith(
        'ROLE-00000001',
      );
      expect(roleRepository.findById).not.toHaveBeenCalled();
    });

    it('should throw RoleNotFoundError when role is not found', async () => {
      // Arrange
      const query = new GetRoleByIdQuery('ROLE-99999999', true);
      roleRepository.findByIdWithPermissions.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(RoleNotFoundError);
      await expect(handler.execute(query)).rejects.toThrow(
        "Role with identifier 'ROLE-99999999' not found",
      );
      expect(roleRepository.findByIdWithPermissions).toHaveBeenCalledWith(
        'ROLE-99999999',
      );
    });

    it('should throw RoleNotFoundError when role is not found without permissions', async () => {
      // Arrange
      const query = new GetRoleByIdQuery('ROLE-99999999', false);
      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(RoleNotFoundError);
      expect(roleRepository.findById).toHaveBeenCalledWith('ROLE-99999999');
    });

    it('should use includePermissions default value of true', async () => {
      // Arrange
      const query = new GetRoleByIdQuery('ROLE-00000001');
      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockRoleWithPermissions,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result.permissions).toBeDefined();
      expect(roleRepository.findByIdWithPermissions).toHaveBeenCalledWith(
        'ROLE-00000001',
      );
    });
  });
});
