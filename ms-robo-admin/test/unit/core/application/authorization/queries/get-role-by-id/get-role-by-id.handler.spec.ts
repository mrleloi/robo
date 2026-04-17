import { GetRoleByIdHandler } from '@core/application/authorization/queries/get-role-by-id/get-role-by-id.handler';
import { GetRoleByIdQuery } from '@core/application/authorization/queries/get-role-by-id/get-role-by-id.query';
import { RoleNotFoundError } from '@core/domain/authorization/errors';
import { createMockRoleRepository } from '@test/helpers';

describe('GetRoleByIdHandler', () => {
  let handler: GetRoleByIdHandler;
  let roleRepository: ReturnType<typeof createMockRoleRepository>;

  const mockRole = {
    id: 'ROLE-001',
    name: 'admin',
    displayName: 'Administrator',
    description: 'Full admin access',
    isSystem: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockRoleWithPermissions = {
    ...mockRole,
    permissions: [
      {
        id: 'RPERM-001',
        permissionCode: 'users:manage',
        resource: 'users',
        action: 'manage',
        scope: 'global',
      },
      {
        id: 'RPERM-002',
        permissionCode: 'accounts:read',
        resource: 'accounts',
        action: 'read',
        scope: 'company',
      },
    ],
  };

  beforeEach(() => {
    roleRepository = createMockRoleRepository();

    handler = new GetRoleByIdHandler(roleRepository);
  });

  describe('execute', () => {
    it('should return role by ID without permissions', async () => {
      // Arrange
      const query = new GetRoleByIdQuery('ROLE-001', false);
      roleRepository.findById.mockResolvedValue(mockRole as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.id).toBe('ROLE-001');
      expect(result.name).toBe('admin');
      expect(roleRepository.findById).toHaveBeenCalledWith('ROLE-001');
      expect(roleRepository.findByIdWithPermissions).not.toHaveBeenCalled();
    });

    it('should return role with permissions when requested', async () => {
      // Arrange
      const query = new GetRoleByIdQuery('ROLE-001', true);
      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockRoleWithPermissions as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.permissions).toBeDefined();
      expect(result.permissions).toHaveLength(2);
      expect(roleRepository.findByIdWithPermissions).toHaveBeenCalledWith(
        'ROLE-001',
      );
      expect(roleRepository.findById).not.toHaveBeenCalled();
    });

    it('should throw RoleNotFoundError when role does not exist', async () => {
      // Arrange
      const query = new GetRoleByIdQuery('ROLE-NONEXISTENT', false);
      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(RoleNotFoundError);
    });

    it('should throw RoleNotFoundError when role with permissions does not exist', async () => {
      // Arrange
      const query = new GetRoleByIdQuery('ROLE-NONEXISTENT', true);
      roleRepository.findByIdWithPermissions.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(RoleNotFoundError);
    });

    it('should map role properties correctly', async () => {
      // Arrange
      const query = new GetRoleByIdQuery('ROLE-001', false);
      roleRepository.findById.mockResolvedValue(mockRole as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toMatchObject({
        id: 'ROLE-001',
        name: 'admin',
        displayName: 'Administrator',
        description: 'Full admin access',
        isSystem: true,
      });
      expect(result.createdAt).toBeDefined();
      expect(result.updatedAt).toBeDefined();
    });

    it('should map permission properties correctly', async () => {
      // Arrange
      const query = new GetRoleByIdQuery('ROLE-001', true);
      roleRepository.findByIdWithPermissions.mockResolvedValue(
        mockRoleWithPermissions as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.permissions![0]).toMatchObject({
        code: 'users:manage',
        resource: 'users',
        action: 'manage',
        scope: 'global',
      });
    });

    it('should not include permissions when not requested', async () => {
      // Arrange
      const query = new GetRoleByIdQuery('ROLE-001', false);
      roleRepository.findById.mockResolvedValue(mockRole as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.permissions).toBeUndefined();
    });

    it('should handle role with null description', async () => {
      // Arrange
      const query = new GetRoleByIdQuery('ROLE-001', false);
      const roleWithNullDescription = { ...mockRole, description: null };
      roleRepository.findById.mockResolvedValue(roleWithNullDescription as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.description).toBeNull();
    });

    it('should handle role with empty permissions array', async () => {
      // Arrange
      const query = new GetRoleByIdQuery('ROLE-001', true);
      const roleWithEmptyPermissions = {
        ...mockRoleWithPermissions,
        permissions: [],
      };
      roleRepository.findByIdWithPermissions.mockResolvedValue(
        roleWithEmptyPermissions as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.permissions).toEqual([]);
    });
  });
});
