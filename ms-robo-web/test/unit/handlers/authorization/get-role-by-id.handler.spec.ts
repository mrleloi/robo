import { GetRoleByIdHandler } from '@core/application/authorization/queries/get-role-by-id/get-role-by-id.handler';
import { GetRoleByIdQuery } from '@core/application/authorization/queries/get-role-by-id/get-role-by-id.query';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { RoleNotFoundError } from '@core/domain/authorization/errors';

describe('GetRoleByIdHandler', () => {
  let handler: GetRoleByIdHandler;
  let roleRepository: any;

  beforeEach(() => {
    roleRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      findByIdWithPermissions: jest.fn(),
    };
    handler = new GetRoleByIdHandler(roleRepository);
  });

  describe('execute', () => {
    it('should return role with permissions by default', async () => {
      const roleWithPermissions = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
        displayName: 'Administrator',
        description: 'Admin role',
        isSystem: false,
        permissions: [
          {
            id: 'perm-1',
            roleId: 'role-123',
            permissionCode: 'user:read',
            resource: 'user',
            action: 'read',
            scope: 'global',
            createdAt: new Date(),
          },
          {
            id: 'perm-2',
            roleId: 'role-123',
            permissionCode: 'user:write',
            resource: 'user',
            action: 'write',
            scope: 'company',
            createdAt: new Date(),
          },
        ],
      });

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        roleWithPermissions,
      );

      const query = new GetRoleByIdQuery('role-123');
      const result = await handler.execute(query);

      expect(roleRepository.findByIdWithPermissions).toHaveBeenCalledWith(
        'role-123',
      );
      expect(roleRepository.findById).not.toHaveBeenCalled();
      expect(result).toEqual({
        id: 'role-123',
        name: 'ADMIN',
        displayName: 'Administrator',
        description: 'Admin role',
        isSystem: false,
        permissions: [
          {
            code: 'user:read',
            resource: 'user',
            action: 'read',
            scope: 'global',
          },
          {
            code: 'user:write',
            resource: 'user',
            action: 'write',
            scope: 'company',
          },
        ],
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
    });

    it('should return role without permissions when includePermissions is false', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
        displayName: 'Administrator',
        description: 'Admin role',
        isSystem: false,
      });

      roleRepository.findById.mockResolvedValue(role);

      const query = new GetRoleByIdQuery('role-123', false);
      const result = await handler.execute(query);

      expect(roleRepository.findById).toHaveBeenCalledWith('role-123');
      expect(roleRepository.findByIdWithPermissions).not.toHaveBeenCalled();
      expect(result).toEqual({
        id: 'role-123',
        name: 'ADMIN',
        displayName: 'Administrator',
        description: 'Admin role',
        isSystem: false,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
      expect(result.permissions).toBeUndefined();
    });

    it('should throw RoleNotFoundError when role does not exist', async () => {
      roleRepository.findByIdWithPermissions.mockResolvedValue(null);

      const query = new GetRoleByIdQuery('non-existent-role');

      await expect(handler.execute(query)).rejects.toThrow(RoleNotFoundError);
    });

    it('should throw RoleNotFoundError when role not found without permissions', async () => {
      roleRepository.findById.mockResolvedValue(null);

      const query = new GetRoleByIdQuery('non-existent-role', false);

      await expect(handler.execute(query)).rejects.toThrow(RoleNotFoundError);
    });

    it('should return system role correctly', async () => {
      const systemRole = TestBuilder.createRole({
        id: 'system-role-id',
        name: 'SUPER_ADMIN',
        displayName: 'Super Administrator',
        description: 'System super admin role',
        isSystem: true,
        permissions: [],
      });

      roleRepository.findByIdWithPermissions.mockResolvedValue(systemRole);

      const query = new GetRoleByIdQuery('system-role-id');
      const result = await handler.execute(query);

      expect(result.isSystem).toBe(true);
      expect(result.name).toBe('SUPER_ADMIN');
    });

    it('should return role with empty permissions array when role has no permissions', async () => {
      const roleWithNoPermissions = TestBuilder.createRole({
        id: 'role-123',
        name: 'VIEWER',
        displayName: 'Viewer',
        isSystem: false,
        permissions: [],
      });

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        roleWithNoPermissions,
      );

      const query = new GetRoleByIdQuery('role-123');
      const result = await handler.execute(query);

      expect(result.permissions).toEqual([]);
    });

    it('should handle null description', async () => {
      const roleWithNullDescription = TestBuilder.createRole({
        id: 'role-123',
        name: 'BASIC',
        displayName: 'Basic Role',
        description: null,
        isSystem: false,
        permissions: [],
      });

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        roleWithNullDescription,
      );

      const query = new GetRoleByIdQuery('role-123');
      const result = await handler.execute(query);

      expect(result.description).toBeNull();
    });
  });
});
