import { UpdateRoleHandler } from '@core/application/authorization/commands/update-role/update-role.handler';
import { UpdateRoleCommand } from '@core/application/authorization/commands/update-role/update-role.command';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import {
  RoleNotFoundError,
  RoleNameAlreadyExistsError,
  CannotModifySystemRoleError,
} from '@core/domain/authorization/errors';

describe('UpdateRoleHandler', () => {
  let handler: UpdateRoleHandler;
  let roleRepository: any;

  beforeEach(() => {
    roleRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      findByIdWithPermissions: jest.fn(),
      findByName: jest.fn(),
      update: jest.fn(),
    };
    handler = new UpdateRoleHandler(roleRepository);
  });

  describe('execute', () => {
    it('should update role name and displayName successfully', async () => {
      const existingRole = TestBuilder.createRole({
        id: 'role-123',
        name: 'OLD_NAME',
        displayName: 'Old Display Name',
        description: 'Original description',
        isSystem: false,
        permissions: [],
      });
      const updatedRole = TestBuilder.createRole({
        id: 'role-123',
        name: 'NEW_NAME',
        displayName: 'New Display Name',
        description: 'Original description',
        isSystem: false,
      });

      roleRepository.findByIdWithPermissions.mockResolvedValue(existingRole);
      roleRepository.findByName.mockResolvedValue(null);
      roleRepository.update.mockResolvedValue(updatedRole);

      const command = new UpdateRoleCommand(
        'role-123',
        'NEW_NAME',
        'New Display Name',
      );
      const result = await handler.execute(command);

      expect(roleRepository.findByIdWithPermissions).toHaveBeenCalledWith(
        'role-123',
      );
      expect(roleRepository.findByName).toHaveBeenCalledWith('NEW_NAME');
      expect(roleRepository.update).toHaveBeenCalledWith('role-123', {
        name: 'NEW_NAME',
        displayName: 'New Display Name',
      });
      expect(result.id).toBe('role-123');
      expect(result.name).toBe('NEW_NAME');
      expect(result.displayName).toBe('New Display Name');
    });

    it('should update only description when provided', async () => {
      const existingRole = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
        displayName: 'Administrator',
        description: 'Old description',
        isSystem: false,
        permissions: [],
      });
      const updatedRole = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
        displayName: 'Administrator',
        description: 'New description',
        isSystem: false,
      });

      roleRepository.findByIdWithPermissions.mockResolvedValue(existingRole);
      roleRepository.update.mockResolvedValue(updatedRole);

      const command = new UpdateRoleCommand(
        'role-123',
        undefined,
        undefined,
        'New description',
      );
      const result = await handler.execute(command);

      expect(roleRepository.findByName).not.toHaveBeenCalled();
      expect(roleRepository.update).toHaveBeenCalledWith('role-123', {
        description: 'New description',
      });
      expect(result.description).toBe('New description');
    });

    it('should throw RoleNotFoundError when role does not exist', async () => {
      roleRepository.findByIdWithPermissions.mockResolvedValue(null);

      const command = new UpdateRoleCommand(
        'non-existent-role',
        'NEW_NAME',
        'New Display Name',
      );

      await expect(handler.execute(command)).rejects.toThrow(RoleNotFoundError);
      expect(roleRepository.update).not.toHaveBeenCalled();
    });

    it('should throw CannotModifySystemRoleError when trying to rename system role', async () => {
      const systemRole = TestBuilder.createRole({
        id: 'system-role-id',
        name: 'SUPER_ADMIN',
        displayName: 'Super Admin',
        isSystem: true,
        permissions: [],
      });

      roleRepository.findByIdWithPermissions.mockResolvedValue(systemRole);

      const command = new UpdateRoleCommand(
        'system-role-id',
        'NEW_NAME',
        'New Display Name',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        CannotModifySystemRoleError,
      );
      expect(roleRepository.update).not.toHaveBeenCalled();
    });

    it('should allow updating displayName and description for system role', async () => {
      const systemRole = TestBuilder.createRole({
        id: 'system-role-id',
        name: 'SUPER_ADMIN',
        displayName: 'Super Admin',
        description: 'Original description',
        isSystem: true,
        permissions: [],
      });
      const updatedRole = TestBuilder.createRole({
        id: 'system-role-id',
        name: 'SUPER_ADMIN',
        displayName: 'Updated Super Admin',
        description: 'Updated description',
        isSystem: true,
      });

      roleRepository.findByIdWithPermissions.mockResolvedValue(systemRole);
      roleRepository.update.mockResolvedValue(updatedRole);

      const command = new UpdateRoleCommand(
        'system-role-id',
        undefined,
        'Updated Super Admin',
        'Updated description',
      );
      const result = await handler.execute(command);

      expect(roleRepository.update).toHaveBeenCalledWith('system-role-id', {
        displayName: 'Updated Super Admin',
        description: 'Updated description',
      });
      expect(result.displayName).toBe('Updated Super Admin');
      expect(result.description).toBe('Updated description');
    });

    it('should throw RoleNameAlreadyExistsError when new name is taken', async () => {
      const existingRole = TestBuilder.createRole({
        id: 'role-123',
        name: 'OLD_NAME',
        displayName: 'Old Display Name',
        isSystem: false,
        permissions: [],
      });
      const conflictingRole = TestBuilder.createRole({
        id: 'role-456',
        name: 'TAKEN_NAME',
      });

      roleRepository.findByIdWithPermissions.mockResolvedValue(existingRole);
      roleRepository.findByName.mockResolvedValue(conflictingRole);

      const command = new UpdateRoleCommand(
        'role-123',
        'TAKEN_NAME',
        'New Display Name',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        RoleNameAlreadyExistsError,
      );
      expect(roleRepository.update).not.toHaveBeenCalled();
    });

    it('should not check name uniqueness when name is unchanged', async () => {
      const existingRole = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
        displayName: 'Administrator',
        isSystem: false,
        permissions: [],
      });
      const updatedRole = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
        displayName: 'Updated Administrator',
        isSystem: false,
      });

      roleRepository.findByIdWithPermissions.mockResolvedValue(existingRole);
      roleRepository.update.mockResolvedValue(updatedRole);

      const command = new UpdateRoleCommand(
        'role-123',
        'ADMIN',
        'Updated Administrator',
      );
      const result = await handler.execute(command);

      expect(roleRepository.findByName).not.toHaveBeenCalled();
      expect(result.displayName).toBe('Updated Administrator');
    });

    it('should return permissions in the result when role has permissions', async () => {
      const existingRole = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
        displayName: 'Administrator',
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
      const updatedRole = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
        displayName: 'Updated Admin',
        isSystem: false,
      });

      roleRepository.findByIdWithPermissions.mockResolvedValue(existingRole);
      roleRepository.update.mockResolvedValue(updatedRole);

      const command = new UpdateRoleCommand(
        'role-123',
        undefined,
        'Updated Admin',
      );
      const result = await handler.execute(command);

      expect(result.permissions).toHaveLength(2);
      expect(result.permissions).toEqual([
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
      ]);
    });

    it('should handle null description update', async () => {
      const existingRole = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
        displayName: 'Administrator',
        description: 'Has a description',
        isSystem: false,
        permissions: [],
      });
      const updatedRole = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
        displayName: 'Administrator',
        description: null,
        isSystem: false,
      });

      roleRepository.findByIdWithPermissions.mockResolvedValue(existingRole);
      roleRepository.update.mockResolvedValue(updatedRole);

      const command = new UpdateRoleCommand(
        'role-123',
        undefined,
        undefined,
        null,
      );
      const result = await handler.execute(command);

      expect(roleRepository.update).toHaveBeenCalledWith('role-123', {
        description: null,
      });
      expect(result.description).toBeNull();
    });
  });
});
