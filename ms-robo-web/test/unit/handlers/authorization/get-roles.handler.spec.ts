import { GetRolesHandler } from '@core/application/authorization/queries/get-roles/get-roles.handler';
import { GetRolesQuery } from '@core/application/authorization/queries/get-roles/get-roles.query';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';

describe('GetRolesHandler', () => {
  let handler: GetRolesHandler;
  let roleRepository: any;

  beforeEach(() => {
    roleRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findAll: jest.fn(),
      findAllWithPermissions: jest.fn(),
    };
    handler = new GetRolesHandler(roleRepository);
  });

  describe('execute', () => {
    it('should return all roles without permissions by default', async () => {
      const roles = [
        TestBuilder.createRole({
          id: 'role-1',
          name: 'ADMIN',
          displayName: 'Administrator',
          description: 'Admin role',
          isSystem: false,
        }),
        TestBuilder.createRole({
          id: 'role-2',
          name: 'USER',
          displayName: 'User',
          description: 'Basic user role',
          isSystem: false,
        }),
      ];

      roleRepository.findAll.mockResolvedValue(roles);

      const query = new GetRolesQuery();
      const result = await handler.execute(query);

      expect(roleRepository.findAll).toHaveBeenCalled();
      expect(roleRepository.findAllWithPermissions).not.toHaveBeenCalled();
      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        id: 'role-1',
        name: 'ADMIN',
        displayName: 'Administrator',
        description: 'Admin role',
        isSystem: false,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
      expect(result[0].permissions).toBeUndefined();
    });

    it('should return all roles with permissions when includePermissions is true', async () => {
      const rolesWithPermissions = [
        TestBuilder.createRole({
          id: 'role-1',
          name: 'ADMIN',
          displayName: 'Administrator',
          description: 'Admin role',
          isSystem: false,
          permissions: [
            {
              id: 'perm-1',
              roleId: 'role-1',
              permissionCode: 'user:read',
              resource: 'user',
              action: 'read',
              scope: 'global',
              createdAt: new Date(),
            },
          ],
        }),
        TestBuilder.createRole({
          id: 'role-2',
          name: 'USER',
          displayName: 'User',
          description: 'Basic user role',
          isSystem: false,
          permissions: [],
        }),
      ];

      roleRepository.findAllWithPermissions.mockResolvedValue(
        rolesWithPermissions,
      );

      const query = new GetRolesQuery(true);
      const result = await handler.execute(query);

      expect(roleRepository.findAllWithPermissions).toHaveBeenCalled();
      expect(roleRepository.findAll).not.toHaveBeenCalled();
      expect(result).toHaveLength(2);
      expect(result[0].permissions).toEqual([
        {
          code: 'user:read',
          resource: 'user',
          action: 'read',
          scope: 'global',
        },
      ]);
      expect(result[1].permissions).toEqual([]);
    });

    it('should return empty array when no roles exist', async () => {
      roleRepository.findAll.mockResolvedValue([]);

      const query = new GetRolesQuery();
      const result = await handler.execute(query);

      expect(result).toEqual([]);
    });

    it('should handle roles with multiple permissions', async () => {
      const roleWithMultiplePermissions = TestBuilder.createRole({
        id: 'role-1',
        name: 'SUPER_ADMIN',
        displayName: 'Super Administrator',
        isSystem: true,
        permissions: [
          {
            id: 'perm-1',
            roleId: 'role-1',
            permissionCode: 'user:create',
            resource: 'user',
            action: 'create',
            scope: 'global',
            createdAt: new Date(),
          },
          {
            id: 'perm-2',
            roleId: 'role-1',
            permissionCode: 'user:delete',
            resource: 'user',
            action: 'delete',
            scope: 'global',
            createdAt: new Date(),
          },
          {
            id: 'perm-3',
            roleId: 'role-1',
            permissionCode: 'role:manage',
            resource: 'role',
            action: 'manage',
            scope: 'global',
            createdAt: new Date(),
          },
        ],
      });

      roleRepository.findAllWithPermissions.mockResolvedValue([
        roleWithMultiplePermissions,
      ]);

      const query = new GetRolesQuery(true);
      const result = await handler.execute(query);

      expect(result[0].permissions).toHaveLength(3);
      expect(result[0].permissions).toEqual([
        {
          code: 'user:create',
          resource: 'user',
          action: 'create',
          scope: 'global',
        },
        {
          code: 'user:delete',
          resource: 'user',
          action: 'delete',
          scope: 'global',
        },
        {
          code: 'role:manage',
          resource: 'role',
          action: 'manage',
          scope: 'global',
        },
      ]);
    });

    it('should correctly map system and non-system roles', async () => {
      const mixedRoles = [
        TestBuilder.createRole({
          id: 'system-role',
          name: 'SUPER_ADMIN',
          displayName: 'Super Admin',
          isSystem: true,
        }),
        TestBuilder.createRole({
          id: 'custom-role',
          name: 'MANAGER',
          displayName: 'Manager',
          isSystem: false,
        }),
      ];

      roleRepository.findAll.mockResolvedValue(mixedRoles);

      const query = new GetRolesQuery();
      const result = await handler.execute(query);

      expect(result[0].isSystem).toBe(true);
      expect(result[1].isSystem).toBe(false);
    });

    it('should handle roles with null description', async () => {
      const roleWithNullDescription = TestBuilder.createRole({
        id: 'role-1',
        name: 'BASIC',
        displayName: 'Basic Role',
        description: null,
        isSystem: false,
      });

      roleRepository.findAll.mockResolvedValue([roleWithNullDescription]);

      const query = new GetRolesQuery();
      const result = await handler.execute(query);

      expect(result[0].description).toBeNull();
    });

    it('should handle roles with undefined permissions', async () => {
      const roleWithUndefinedPermissions = TestBuilder.createRole({
        id: 'role-1',
        name: 'VIEWER',
        displayName: 'Viewer',
        isSystem: false,
      });
      // Remove permissions property to simulate undefined
      delete (roleWithUndefinedPermissions as any).permissions;

      roleRepository.findAllWithPermissions.mockResolvedValue([
        roleWithUndefinedPermissions,
      ]);

      const query = new GetRolesQuery(true);
      const result = await handler.execute(query);

      expect(result[0].permissions).toBeUndefined();
    });
  });
});
