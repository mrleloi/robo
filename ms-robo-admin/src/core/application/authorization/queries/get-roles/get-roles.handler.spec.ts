import { GetRolesHandler } from './get-roles.handler';
import { GetRolesQuery } from './get-roles.query';
import { RoleRepository } from '@persistence/repositories/abstracts';
import { RoleEntity } from '@persistence/entities/authorization/role.entity';
import { RolePermissionEntity } from '@persistence/entities/authorization/role-permission.entity';

describe('GetRolesHandler', () => {
  let handler: GetRolesHandler;
  let roleRepository: jest.Mocked<RoleRepository>;

  const mockRoles = [
    {
      id: 'ROLE-00000001',
      name: 'admin',
      displayName: 'Administrator',
      description: 'System administrator with full access',
      isSystem: true,
      userType: 'admin' as const,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
      createdBy: null,
      updatedBy: null,
      deletedAt: null,
      deletedBy: null,
    },
    {
      id: 'ROLE-00000002',
      name: 'user',
      displayName: 'Regular User',
      description: null,
      isSystem: false,
      userType: 'client' as const,
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
      createdBy: null,
      updatedBy: null,
      deletedAt: null,
      deletedBy: null,
    },
  ] as unknown as RoleEntity[];

  const mockPermissions = [
    {
      id: 'PERM-00000001',
      roleId: 'ROLE-00000001',
      permissionCode: 'users:read',
      resource: 'users',
      action: 'read',
      scope: 'global',
      createdAt: new Date('2024-01-01'),
    },
    {
      id: 'PERM-00000002',
      roleId: 'ROLE-00000001',
      permissionCode: 'users:write',
      resource: 'users',
      action: 'write',
      scope: 'global',
      createdAt: new Date('2024-01-01'),
    },
  ] as unknown as RolePermissionEntity[];

  const mockRolesWithPermissions = [
    {
      ...mockRoles[0],
      permissions: mockPermissions,
    },
    {
      ...mockRoles[1],
      permissions: [],
    },
  ] as unknown as RoleEntity[];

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

    handler = new GetRolesHandler(roleRepository);
  });

  describe('execute', () => {
    it('should return all roles without permissions when includePermissions is false', async () => {
      // Arrange
      const query = new GetRolesQuery(false);
      roleRepository.findAll.mockResolvedValue(mockRoles);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('ROLE-00000001');
      expect(result[0].name).toBe('admin');
      expect(result[0].displayName).toBe('Administrator');
      expect(result[0].description).toBe(
        'System administrator with full access',
      );
      expect(result[0].isSystem).toBe(true);
      expect(result[0].permissions).toBeUndefined();
      expect(result[1].id).toBe('ROLE-00000002');
      expect(result[1].name).toBe('user');
      expect(roleRepository.findAll).toHaveBeenCalledTimes(1);
      expect(roleRepository.findAllWithPermissions).not.toHaveBeenCalled();
    });

    it('should return all roles without permissions when query has default value', async () => {
      // Arrange
      const query = new GetRolesQuery();
      roleRepository.findAll.mockResolvedValue(mockRoles);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].permissions).toBeUndefined();
      expect(result[1].permissions).toBeUndefined();
      expect(roleRepository.findAll).toHaveBeenCalledTimes(1);
      expect(roleRepository.findAllWithPermissions).not.toHaveBeenCalled();
    });

    it('should return all roles with permissions when includePermissions is true', async () => {
      // Arrange
      const query = new GetRolesQuery(true);
      roleRepository.findAllWithPermissions.mockResolvedValue(
        mockRolesWithPermissions,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('ROLE-00000001');
      expect(result[0].name).toBe('admin');
      expect(result[0].permissions).toBeDefined();
      expect(result[0].permissions).toHaveLength(2);
      expect(result[0].permissions![0].code).toBe('users:read');
      expect(result[0].permissions![0].resource).toBe('users');
      expect(result[0].permissions![0].action).toBe('read');
      expect(result[0].permissions![0].scope).toBe('global');
      expect(result[0].permissions![1].code).toBe('users:write');
      expect(result[1].permissions).toEqual([]);
      expect(roleRepository.findAllWithPermissions).toHaveBeenCalledTimes(1);
      expect(roleRepository.findAll).not.toHaveBeenCalled();
    });

    it('should return empty array when no roles exist', async () => {
      // Arrange
      const query = new GetRolesQuery(false);
      roleRepository.findAll.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toEqual([]);
      expect(roleRepository.findAll).toHaveBeenCalledTimes(1);
    });

    it('should return empty array with permissions when no roles exist', async () => {
      // Arrange
      const query = new GetRolesQuery(true);
      roleRepository.findAllWithPermissions.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toEqual([]);
      expect(roleRepository.findAllWithPermissions).toHaveBeenCalledTimes(1);
    });

    it('should correctly map role properties', async () => {
      // Arrange
      const query = new GetRolesQuery(false);
      roleRepository.findAll.mockResolvedValue([mockRoles[0]]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        id: 'ROLE-00000001',
        name: 'admin',
        displayName: 'Administrator',
        description: 'System administrator with full access',
        isSystem: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      });
    });

    it('should handle role with null description', async () => {
      // Arrange
      const query = new GetRolesQuery(false);
      roleRepository.findAll.mockResolvedValue([mockRoles[1]]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].description).toBeNull();
    });

    it('should handle role with undefined permissions array', async () => {
      // Arrange
      const query = new GetRolesQuery(true);
      const roleWithUndefinedPermissions = {
        ...mockRoles[0],
        permissions: undefined,
      } as unknown as RoleEntity;
      roleRepository.findAllWithPermissions.mockResolvedValue([
        roleWithUndefinedPermissions,
      ]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].permissions).toBeUndefined();
    });

    it('should correctly map all permission properties', async () => {
      // Arrange
      const query = new GetRolesQuery(true);
      const roleWithPermission = {
        ...mockRoles[0],
        permissions: [
          {
            id: 'PERM-00000001',
            roleId: 'ROLE-00000001',
            permissionCode: 'accounts:manage',
            resource: 'accounts',
            action: 'manage',
            scope: 'company',
            createdAt: new Date('2024-01-01'),
          },
        ],
      } as unknown as RoleEntity;
      roleRepository.findAllWithPermissions.mockResolvedValue([
        roleWithPermission,
      ]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result[0].permissions).toHaveLength(1);
      expect(result[0].permissions![0]).toEqual({
        code: 'accounts:manage',
        resource: 'accounts',
        action: 'manage',
        scope: 'company',
      });
    });

    it('should handle multiple roles with various permission scopes', async () => {
      // Arrange
      const query = new GetRolesQuery(true);
      const rolesWithVariousScopes = [
        {
          ...mockRoles[0],
          permissions: [
            {
              id: 'PERM-00000001',
              roleId: 'ROLE-00000001',
              permissionCode: 'users:read',
              resource: 'users',
              action: 'read',
              scope: 'global',
              createdAt: new Date(),
            },
          ],
        },
        {
          ...mockRoles[1],
          permissions: [
            {
              id: 'PERM-00000002',
              roleId: 'ROLE-00000002',
              permissionCode: 'users:read',
              resource: 'users',
              action: 'read',
              scope: 'own',
              createdAt: new Date(),
            },
          ],
        },
      ] as unknown as RoleEntity[];
      roleRepository.findAllWithPermissions.mockResolvedValue(
        rolesWithVariousScopes,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].permissions![0].scope).toBe('global');
      expect(result[1].permissions![0].scope).toBe('own');
    });
  });
});
