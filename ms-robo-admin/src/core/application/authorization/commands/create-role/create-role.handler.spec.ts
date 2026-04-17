import { CreateRoleHandler } from './create-role.handler';
import { CreateRoleCommand } from './create-role.command';
import { RoleRepository } from '@persistence/repositories/abstracts';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { RoleNameAlreadyExistsError } from '@core/domain/authorization/errors';

describe('CreateRoleHandler', () => {
  let handler: CreateRoleHandler;
  let roleRepository: jest.Mocked<RoleRepository>;
  let idGenerator: jest.Mocked<IdGeneratorPort>;

  const mockCreatedRole = {
    id: 'ROLE-00000001',
    name: 'test_role',
    displayName: 'Test Role',
    description: 'A test role for testing',
    isSystem: false,
    createdAt: new Date('2024-01-15T10:00:00Z'),
    updatedAt: null,
  };

  const mockPermission = {
    id: 'RPERM-00000001',
    permissionCode: 'users:read',
    resource: 'users',
    action: 'read',
    scope: 'global' as const,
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

    idGenerator = {
      generate: jest.fn(),
      generateBatch: jest.fn(),
    };

    handler = new CreateRoleHandler(roleRepository, idGenerator);
  });

  describe('execute', () => {
    it('should create role successfully with valid data', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'test_role',
        'Test Role',
        'A test role for testing',
        [],
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('ROLE-00000001');
      roleRepository.create.mockResolvedValue(mockCreatedRole as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('ROLE-00000001');
      expect(result.name).toBe('test_role');
      expect(result.displayName).toBe('Test Role');
      expect(result.description).toBe('A test role for testing');
    });

    it('should set isSystem to false for new roles', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'custom_role',
        'Custom Role',
        'A custom role',
        [],
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('ROLE-00000002');
      roleRepository.create.mockResolvedValue({
        ...mockCreatedRole,
        id: 'ROLE-00000002',
        name: 'custom_role',
        displayName: 'Custom Role',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.isSystem).toBe(false);
      expect(roleRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          isSystem: false,
        }),
      );
    });

    it('should throw RoleNameAlreadyExistsError when role name already exists', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'existing_role',
        'Existing Role',
        'This role already exists',
        [],
      );

      roleRepository.findByName.mockResolvedValue(mockCreatedRole as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RoleNameAlreadyExistsError,
      );
      expect(roleRepository.create).not.toHaveBeenCalled();
    });

    it('should generate unique ID for the role', async () => {
      // Arrange
      const command = new CreateRoleCommand('new_role', 'New Role', null, []);

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('ROLE-00000005');
      roleRepository.create.mockResolvedValue({
        ...mockCreatedRole,
        id: 'ROLE-00000005',
        name: 'new_role',
        displayName: 'New Role',
        description: null,
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(idGenerator.generate).toHaveBeenCalledWith('ROLE');
      expect(roleRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'ROLE-00000005',
        }),
      );
    });

    it('should create role with permissions when provided', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'role_with_perms',
        'Role With Permissions',
        'A role with permissions',
        [
          { code: 'users:read', scope: 'global' },
          { code: 'accounts:write', scope: 'company' },
        ],
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate
        .mockResolvedValueOnce('ROLE-00000003')
        .mockResolvedValueOnce('RPERM-00000001')
        .mockResolvedValueOnce('RPERM-00000002');
      roleRepository.create.mockResolvedValue({
        ...mockCreatedRole,
        id: 'ROLE-00000003',
        name: 'role_with_perms',
      } as any);
      roleRepository.addPermissionToRole
        .mockResolvedValueOnce({
          id: 'RPERM-00000001',
          permissionCode: 'users:read',
          resource: 'users',
          action: 'read',
          scope: 'global',
        } as any)
        .mockResolvedValueOnce({
          id: 'RPERM-00000002',
          permissionCode: 'accounts:write',
          resource: 'accounts',
          action: 'write',
          scope: 'company',
        } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.permissions).toBeDefined();
      expect(result.permissions).toHaveLength(2);
      expect(result.permissions![0]).toEqual({
        code: 'users:read',
        resource: 'users',
        action: 'read',
        scope: 'global',
      });
      expect(result.permissions![1]).toEqual({
        code: 'accounts:write',
        resource: 'accounts',
        action: 'write',
        scope: 'company',
      });
    });

    it('should call addPermissionToRole for each permission', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'role_perms',
        'Role Permissions',
        null,
        [{ code: 'users:read' }, { code: 'users:write' }],
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate
        .mockResolvedValueOnce('ROLE-00000004')
        .mockResolvedValueOnce('RPERM-00000001')
        .mockResolvedValueOnce('RPERM-00000002');
      roleRepository.create.mockResolvedValue({
        ...mockCreatedRole,
        id: 'ROLE-00000004',
      } as any);
      roleRepository.addPermissionToRole.mockResolvedValue(
        mockPermission as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.addPermissionToRole).toHaveBeenCalledTimes(2);
      expect(roleRepository.addPermissionToRole).toHaveBeenCalledWith(
        'ROLE-00000004',
        expect.objectContaining({
          id: 'RPERM-00000001',
          permissionCode: 'users:read',
          resource: 'users',
          action: 'read',
          scope: 'global',
        }),
      );
      expect(roleRepository.addPermissionToRole).toHaveBeenCalledWith(
        'ROLE-00000004',
        expect.objectContaining({
          id: 'RPERM-00000002',
          permissionCode: 'users:write',
          resource: 'users',
          action: 'write',
          scope: 'global',
        }),
      );
    });

    it('should handle empty permissions array', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'no_perms_role',
        'No Permissions Role',
        'A role without permissions',
        [],
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('ROLE-00000006');
      roleRepository.create.mockResolvedValue({
        ...mockCreatedRole,
        id: 'ROLE-00000006',
        name: 'no_perms_role',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.permissions).toEqual([]);
      expect(roleRepository.addPermissionToRole).not.toHaveBeenCalled();
    });

    it('should use default global scope when scope not provided', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'default_scope_role',
        'Default Scope Role',
        null,
        [{ code: 'users:read' }], // No scope provided
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate
        .mockResolvedValueOnce('ROLE-00000007')
        .mockResolvedValueOnce('RPERM-00000001');
      roleRepository.create.mockResolvedValue({
        ...mockCreatedRole,
        id: 'ROLE-00000007',
      } as any);
      roleRepository.addPermissionToRole.mockResolvedValue({
        ...mockPermission,
        scope: 'global',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.addPermissionToRole).toHaveBeenCalledWith(
        'ROLE-00000007',
        expect.objectContaining({
          scope: 'global',
        }),
      );
    });

    it('should pass correct data to repository.create', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'manager',
        'Manager Role',
        'Role for managers',
        [],
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('ROLE-00000008');
      roleRepository.create.mockResolvedValue({
        ...mockCreatedRole,
        id: 'ROLE-00000008',
        name: 'manager',
        displayName: 'Manager Role',
        description: 'Role for managers',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.create).toHaveBeenCalledWith({
        id: 'ROLE-00000008',
        name: 'manager',
        displayName: 'Manager Role',
        description: 'Role for managers',
        isSystem: false,
      });
    });

    it('should handle null description', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'simple_role',
        'Simple Role',
        null,
        [],
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('ROLE-00000009');
      roleRepository.create.mockResolvedValue({
        ...mockCreatedRole,
        id: 'ROLE-00000009',
        name: 'simple_role',
        displayName: 'Simple Role',
        description: null,
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.description).toBeNull();
      expect(roleRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          description: null,
        }),
      );
    });

    it('should correctly parse permission code into resource and action', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'parsed_role',
        'Parsed Role',
        null,
        [{ code: 'accounts:manage', scope: 'branch' }],
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate
        .mockResolvedValueOnce('ROLE-00000010')
        .mockResolvedValueOnce('RPERM-00000003');
      roleRepository.create.mockResolvedValue({
        ...mockCreatedRole,
        id: 'ROLE-00000010',
      } as any);
      roleRepository.addPermissionToRole.mockResolvedValue({
        id: 'RPERM-00000003',
        permissionCode: 'accounts:manage',
        resource: 'accounts',
        action: 'manage',
        scope: 'branch',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(roleRepository.addPermissionToRole).toHaveBeenCalledWith(
        'ROLE-00000010',
        expect.objectContaining({
          permissionCode: 'accounts:manage',
          resource: 'accounts',
          action: 'manage',
          scope: 'branch',
        }),
      );
      expect(result.permissions![0]).toEqual({
        code: 'accounts:manage',
        resource: 'accounts',
        action: 'manage',
        scope: 'branch',
      });
    });

    it('should return createdAt and updatedAt from the created role', async () => {
      // Arrange
      const createdAt = new Date('2024-01-20T15:30:00Z');
      const updatedAt = new Date('2024-01-20T15:30:00Z');
      const command = new CreateRoleCommand(
        'dated_role',
        'Dated Role',
        null,
        [],
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('ROLE-00000011');
      roleRepository.create.mockResolvedValue({
        ...mockCreatedRole,
        id: 'ROLE-00000011',
        createdAt,
        updatedAt,
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.createdAt).toEqual(createdAt);
      expect(result.updatedAt).toEqual(updatedAt);
    });
  });
});
