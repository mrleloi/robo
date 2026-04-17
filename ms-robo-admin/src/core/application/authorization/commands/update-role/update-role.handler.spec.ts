import { UpdateRoleHandler } from './update-role.handler';
import { UpdateRoleCommand } from './update-role.command';
import { RoleRepository } from '@persistence/repositories/abstracts';
import {
  RoleNotFoundError,
  RoleNameAlreadyExistsError,
  CannotModifySystemRoleError,
} from '@core/domain/authorization/errors';

describe('UpdateRoleHandler', () => {
  let handler: UpdateRoleHandler;
  let roleRepository: jest.Mocked<RoleRepository>;

  const mockExistingRole = {
    id: 'ROLE-00000001',
    name: 'test-role',
    displayName: 'Test Role',
    description: 'A test role description',
    isSystem: false,
    userType: 'client' as const,
    permissions: [
      {
        id: 'PERM-00000001',
        roleId: 'ROLE-00000001',
        permissionCode: 'users:read',
        resource: 'users',
        action: 'read',
        scope: 'global' as const,
        createdAt: new Date(),
      },
    ],
    createdAt: new Date(),
    updatedAt: null,
  };

  const mockUpdatedRole = {
    id: 'ROLE-00000001',
    name: 'updated-role',
    displayName: 'Updated Role',
    description: 'An updated description',
    isSystem: false,
    userType: 'client' as const,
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
      addPermissionToRole: jest.fn(),
      removePermissionFromRole: jest.fn(),
    } as jest.Mocked<RoleRepository>;

    handler = new UpdateRoleHandler(roleRepository);
  });

  describe('execute', () => {
    it('should update role successfully with all fields', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        'updated-role',
        'Updated Role',
        'An updated description',
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockExistingRole as any,
      );
      roleRepository.findByName.mockResolvedValue(null);
      roleRepository.update.mockResolvedValue(mockUpdatedRole as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('ROLE-00000001');
      expect(result.name).toBe('updated-role');
      expect(result.displayName).toBe('Updated Role');
      expect(result.description).toBe('An updated description');
    });

    it('should update only name field when only name is provided', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        'new-name',
        undefined,
        undefined,
      );

      const updatedRole = {
        ...mockExistingRole,
        name: 'new-name',
        updatedAt: new Date(),
      };

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockExistingRole as any,
      );
      roleRepository.findByName.mockResolvedValue(null);
      roleRepository.update.mockResolvedValue(updatedRole as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.name).toBe('new-name');
      expect(roleRepository.update).toHaveBeenCalledWith(
        'ROLE-00000001',
        expect.objectContaining({ name: 'new-name' }),
      );
    });

    it('should update only displayName when only displayName is provided', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        undefined,
        'New Display Name',
        undefined,
      );

      const updatedRole = {
        ...mockExistingRole,
        displayName: 'New Display Name',
        updatedAt: new Date(),
      };

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockExistingRole as any,
      );
      roleRepository.update.mockResolvedValue(updatedRole as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.displayName).toBe('New Display Name');
      expect(roleRepository.update).toHaveBeenCalledWith(
        'ROLE-00000001',
        expect.objectContaining({ displayName: 'New Display Name' }),
      );
    });

    it('should update only description when only description is provided', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        undefined,
        undefined,
        'New description text',
      );

      const updatedRole = {
        ...mockExistingRole,
        description: 'New description text',
        updatedAt: new Date(),
      };

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockExistingRole as any,
      );
      roleRepository.update.mockResolvedValue(updatedRole as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.description).toBe('New description text');
      expect(roleRepository.update).toHaveBeenCalledWith(
        'ROLE-00000001',
        expect.objectContaining({ description: 'New description text' }),
      );
    });

    it('should allow setting description to null', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        undefined,
        undefined,
        null,
      );

      const updatedRole = {
        ...mockExistingRole,
        description: null,
        updatedAt: new Date(),
      };

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockExistingRole as any,
      );
      roleRepository.update.mockResolvedValue(updatedRole as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.description).toBeNull();
      expect(roleRepository.update).toHaveBeenCalledWith(
        'ROLE-00000001',
        expect.objectContaining({ description: null }),
      );
    });

    it('should return permissions in the result', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        undefined,
        'Updated Display Name',
        undefined,
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockExistingRole as any,
      );
      roleRepository.update.mockResolvedValue({
        ...mockExistingRole,
        displayName: 'Updated Display Name',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.permissions).toBeDefined();
      expect(result.permissions).toHaveLength(1);
      expect(result.permissions![0].code).toBe('users:read');
      expect(result.permissions![0].resource).toBe('users');
      expect(result.permissions![0].action).toBe('read');
      expect(result.permissions![0].scope).toBe('global');
    });

    it('should throw RoleNotFoundError when role does not exist', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-NONEXISTENT',
        'new-name',
        undefined,
        undefined,
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(RoleNotFoundError);
      expect(roleRepository.update).not.toHaveBeenCalled();
    });

    it('should throw CannotModifySystemRoleError when trying to rename a system role', async () => {
      // Arrange
      const systemRole = {
        ...mockExistingRole,
        isSystem: true,
      };

      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        'new-name', // Attempting to change name
        undefined,
        undefined,
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        systemRole as any,
      );

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        CannotModifySystemRoleError,
      );
      expect(roleRepository.update).not.toHaveBeenCalled();
    });

    it('should allow updating displayName and description of a system role', async () => {
      // Arrange
      const systemRole = {
        ...mockExistingRole,
        isSystem: true,
      };

      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        undefined, // Not changing name
        'New Display Name',
        'New description',
      );

      const updatedRole = {
        ...systemRole,
        displayName: 'New Display Name',
        description: 'New description',
        updatedAt: new Date(),
      };

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        systemRole as any,
      );
      roleRepository.update.mockResolvedValue(updatedRole as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.displayName).toBe('New Display Name');
      expect(result.description).toBe('New description');
      expect(roleRepository.update).toHaveBeenCalled();
    });

    it('should throw RoleNameAlreadyExistsError when new name already exists', async () => {
      // Arrange
      const existingRoleWithSameName = {
        id: 'ROLE-00000002',
        name: 'existing-role',
        displayName: 'Existing Role',
      };

      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        'existing-role', // Name that already exists
        undefined,
        undefined,
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockExistingRole as any,
      );
      roleRepository.findByName.mockResolvedValue(
        existingRoleWithSameName as any,
      );

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RoleNameAlreadyExistsError,
      );
      expect(roleRepository.update).not.toHaveBeenCalled();
    });

    it('should not check name uniqueness when name is unchanged', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        'test-role', // Same as existing name
        'Updated Display Name',
        undefined,
      );

      const updatedRole = {
        ...mockExistingRole,
        displayName: 'Updated Display Name',
        updatedAt: new Date(),
      };

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockExistingRole as any,
      );
      roleRepository.update.mockResolvedValue(updatedRole as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.findByName).not.toHaveBeenCalled();
      expect(roleRepository.update).toHaveBeenCalled();
    });

    it('should pass correct update payload to repository', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        'new-role-name',
        'New Display Name',
        'New description text',
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockExistingRole as any,
      );
      roleRepository.findByName.mockResolvedValue(null);
      roleRepository.update.mockResolvedValue(mockUpdatedRole as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.update).toHaveBeenCalledWith('ROLE-00000001', {
        name: 'new-role-name',
        displayName: 'New Display Name',
        description: 'New description text',
      });
    });

    it('should not include undefined fields in update payload', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        undefined,
        'Only Display Name',
        undefined,
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockExistingRole as any,
      );
      roleRepository.update.mockResolvedValue({
        ...mockExistingRole,
        displayName: 'Only Display Name',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      const updateCall = roleRepository.update.mock.calls[0][1];
      expect(updateCall).not.toHaveProperty('name');
      expect(updateCall).toHaveProperty('displayName', 'Only Display Name');
      expect(updateCall).not.toHaveProperty('description');
    });

    it('should return correct result structure', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        undefined,
        'Test Display',
        undefined,
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockExistingRole as any,
      );
      roleRepository.update.mockResolvedValue({
        ...mockExistingRole,
        displayName: 'Test Display',
        updatedAt: new Date(),
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name');
      expect(result).toHaveProperty('displayName');
      expect(result).toHaveProperty('description');
      expect(result).toHaveProperty('isSystem');
      expect(result).toHaveProperty('permissions');
      expect(result).toHaveProperty('createdAt');
      expect(result).toHaveProperty('updatedAt');
    });

    it('should handle role without permissions', async () => {
      // Arrange
      const roleWithoutPermissions = {
        ...mockExistingRole,
        permissions: undefined,
      };

      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        undefined,
        'Updated Name',
        undefined,
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        roleWithoutPermissions as any,
      );
      roleRepository.update.mockResolvedValue({
        ...roleWithoutPermissions,
        displayName: 'Updated Name',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.permissions).toBeUndefined();
    });

    it('should handle role with empty permissions array', async () => {
      // Arrange
      const roleWithEmptyPermissions = {
        ...mockExistingRole,
        permissions: [],
      };

      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        undefined,
        'Updated Name',
        undefined,
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        roleWithEmptyPermissions as any,
      );
      roleRepository.update.mockResolvedValue({
        ...roleWithEmptyPermissions,
        displayName: 'Updated Name',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.permissions).toEqual([]);
    });
  });
});
