import { GetRolesHandler } from '@core/application/authorization/queries/get-roles/get-roles.handler';
import { GetRolesQuery } from '@core/application/authorization/queries/get-roles/get-roles.query';
import { createMockRoleRepository } from '@test/helpers';

describe('GetRolesHandler', () => {
  let handler: GetRolesHandler;
  let roleRepository: ReturnType<typeof createMockRoleRepository>;

  const mockRoles = [
    {
      id: 'ROLE-001',
      name: 'admin',
      displayName: 'Administrator',
      description: 'Full admin access',
      isSystem: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'ROLE-002',
      name: 'staff',
      displayName: 'Staff',
      description: 'Staff access',
      isSystem: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const mockRolesWithPermissions = [
    {
      ...mockRoles[0],
      permissions: [
        {
          id: 'RPERM-001',
          permissionCode: 'users:manage',
          resource: 'users',
          action: 'manage',
          scope: 'global',
        },
      ],
    },
    {
      ...mockRoles[1],
      permissions: [
        {
          id: 'RPERM-002',
          permissionCode: 'users:read',
          resource: 'users',
          action: 'read',
          scope: 'company',
        },
      ],
    },
  ];

  beforeEach(() => {
    roleRepository = createMockRoleRepository();

    handler = new GetRolesHandler(roleRepository);
  });

  describe('execute', () => {
    it('should return all roles without permissions', async () => {
      // Arrange
      const query = new GetRolesQuery(false);
      roleRepository.findAll.mockResolvedValue(mockRoles as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(2);
      expect(roleRepository.findAll).toHaveBeenCalled();
      expect(roleRepository.findAllWithPermissions).not.toHaveBeenCalled();
    });

    it('should return roles with permissions when requested', async () => {
      // Arrange
      const query = new GetRolesQuery(true);
      roleRepository.findAllWithPermissions.mockResolvedValue(
        mockRolesWithPermissions as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].permissions).toBeDefined();
      expect(result[0].permissions).toHaveLength(1);
      expect(roleRepository.findAllWithPermissions).toHaveBeenCalled();
      expect(roleRepository.findAll).not.toHaveBeenCalled();
    });

    it('should map role properties correctly', async () => {
      // Arrange
      const query = new GetRolesQuery(false);
      roleRepository.findAll.mockResolvedValue([mockRoles[0]] as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result[0]).toMatchObject({
        id: 'ROLE-001',
        name: 'admin',
        displayName: 'Administrator',
        description: 'Full admin access',
        isSystem: true,
      });
    });

    it('should map permission properties correctly when included', async () => {
      // Arrange
      const query = new GetRolesQuery(true);
      roleRepository.findAllWithPermissions.mockResolvedValue([
        mockRolesWithPermissions[0],
      ] as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result[0].permissions![0]).toMatchObject({
        code: 'users:manage',
        resource: 'users',
        action: 'manage',
        scope: 'global',
      });
    });

    it('should return empty array when no roles exist', async () => {
      // Arrange
      const query = new GetRolesQuery(false);
      roleRepository.findAll.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle roles with empty permissions array', async () => {
      // Arrange
      const query = new GetRolesQuery(true);
      const roleWithEmptyPermissions = { ...mockRoles[0], permissions: [] };
      roleRepository.findAllWithPermissions.mockResolvedValue([
        roleWithEmptyPermissions,
      ] as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result[0].permissions).toEqual([]);
    });

    it('should handle roles with undefined permissions', async () => {
      // Arrange
      const query = new GetRolesQuery(true);
      const roleWithNoPermissions = { ...mockRoles[0], permissions: undefined };
      roleRepository.findAllWithPermissions.mockResolvedValue([
        roleWithNoPermissions,
      ] as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result[0].permissions).toBeUndefined();
    });

    it('should default to not including permissions', async () => {
      // Arrange
      const query = new GetRolesQuery();
      roleRepository.findAll.mockResolvedValue(mockRoles as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(roleRepository.findAll).toHaveBeenCalled();
    });
  });
});
