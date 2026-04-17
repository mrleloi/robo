import { UpdateRoleHandler } from '@core/application/authorization/commands/update-role/update-role.handler';
import { UpdateRoleCommand } from '@core/application/authorization/commands/update-role/update-role.command';
import {
  RoleNotFoundError,
  RoleNameAlreadyExistsError,
  CannotModifySystemRoleError,
} from '@core/domain/authorization/errors';
import { createMockRoleRepository } from '@test/helpers';

describe('UpdateRoleHandler', () => {
  let handler: UpdateRoleHandler;
  let roleRepository: ReturnType<typeof createMockRoleRepository>;

  const mockRole = {
    id: 'ROLE-00000001',
    name: 'custom-role',
    displayName: 'Custom Role',
    description: 'A custom role',
    isSystem: false,
    permissions: [
      {
        id: 'RPERM-001',
        permissionCode: 'users:read',
        resource: 'users',
        action: 'read',
        scope: 'global',
      },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockSystemRole = {
    ...mockRole,
    id: 'ROLE-SYSTEM',
    name: 'admin',
    displayName: 'Administrator',
    isSystem: true,
  };

  beforeEach(() => {
    roleRepository = createMockRoleRepository();

    handler = new UpdateRoleHandler(roleRepository);
  });

  describe('execute', () => {
    it('should update role name successfully', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        'updated-role',
        undefined,
        undefined,
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(mockRole as any);
      roleRepository.findByName.mockResolvedValue(null);
      roleRepository.update.mockResolvedValue({
        ...mockRole,
        name: 'updated-role',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.name).toBe('updated-role');
    });

    it('should update role displayName successfully', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        undefined,
        'Updated Display Name',
        undefined,
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(mockRole as any);
      roleRepository.update.mockResolvedValue({
        ...mockRole,
        displayName: 'Updated Display Name',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.displayName).toBe('Updated Display Name');
    });

    it('should update role description successfully', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        undefined,
        undefined,
        'Updated description',
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(mockRole as any);
      roleRepository.update.mockResolvedValue({
        ...mockRole,
        description: 'Updated description',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.description).toBe('Updated description');
    });

    it('should update multiple fields at once', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        'new-name',
        'New Display Name',
        'New description',
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(mockRole as any);
      roleRepository.findByName.mockResolvedValue(null);
      roleRepository.update.mockResolvedValue({
        ...mockRole,
        name: 'new-name',
        displayName: 'New Display Name',
        description: 'New description',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.name).toBe('new-name');
      expect(result.displayName).toBe('New Display Name');
      expect(result.description).toBe('New description');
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

    it('should throw CannotModifySystemRoleError when trying to rename system role', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-SYSTEM',
        'new-admin-name',
        undefined,
        undefined,
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockSystemRole as any,
      );

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        CannotModifySystemRoleError,
      );
      expect(roleRepository.update).not.toHaveBeenCalled();
    });

    it('should allow updating displayName and description of system role', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-SYSTEM',
        undefined, // Not changing name
        'Updated Admin Display',
        'Updated description',
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockSystemRole as any,
      );
      roleRepository.update.mockResolvedValue({
        ...mockSystemRole,
        displayName: 'Updated Admin Display',
        description: 'Updated description',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.displayName).toBe('Updated Admin Display');
      expect(result.description).toBe('Updated description');
    });

    it('should throw RoleNameAlreadyExistsError when new name already exists', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        'existing-name',
        undefined,
        undefined,
      );

      const existingRoleWithName = {
        ...mockRole,
        id: 'ROLE-OTHER',
        name: 'existing-name',
      };

      roleRepository.findByIdWithPermissions.mockResolvedValue(mockRole as any);
      roleRepository.findByName.mockResolvedValue(existingRoleWithName as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RoleNameAlreadyExistsError,
      );
      expect(roleRepository.update).not.toHaveBeenCalled();
    });

    it('should allow keeping same name', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        'custom-role', // Same name as existing
        'Updated Display',
        undefined,
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(mockRole as any);
      // findByName returns the same role (same name)
      roleRepository.findByName.mockResolvedValue(mockRole as any);
      roleRepository.update.mockResolvedValue({
        ...mockRole,
        displayName: 'Updated Display',
      } as any);

      // Act - should not throw because it's the same role
      // Note: The handler checks `command.name !== existingRole.name` before checking uniqueness
      const result = await handler.execute(command);

      // Assert - name is the same so no uniqueness check needed
      expect(result.displayName).toBe('Updated Display');
    });

    it('should preserve existing permissions in result', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        undefined,
        'Updated Display',
        undefined,
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(mockRole as any);
      roleRepository.update.mockResolvedValue({
        ...mockRole,
        displayName: 'Updated Display',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.permissions).toBeDefined();
      expect(result.permissions).toHaveLength(1);
      expect(result.permissions![0].code).toBe('users:read');
    });

    it('should set description to null when explicitly provided as null', async () => {
      // Arrange
      const command = new UpdateRoleCommand(
        'ROLE-00000001',
        undefined,
        undefined,
        null as unknown as string,
      );

      roleRepository.findByIdWithPermissions.mockResolvedValue(mockRole as any);
      roleRepository.update.mockResolvedValue({
        ...mockRole,
        description: null,
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.description).toBeNull();
    });
  });
});
