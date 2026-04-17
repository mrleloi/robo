import { CreateRoleHandler } from '@core/application/authorization/commands/create-role/create-role.handler';
import { CreateRoleCommand } from '@core/application/authorization/commands/create-role/create-role.command';
import { RoleNameAlreadyExistsError } from '@core/domain/authorization/errors';
import {
  createMockRoleRepository,
  createMockIdGeneratorPort,
} from '@test/helpers';

describe('CreateRoleHandler', () => {
  let handler: CreateRoleHandler;
  let roleRepository: ReturnType<typeof createMockRoleRepository>;
  let idGenerator: ReturnType<typeof createMockIdGeneratorPort>;

  const mockRole = {
    id: 'ROLE-00000001',
    name: 'custom-role',
    displayName: 'Custom Role',
    description: 'A custom role for testing',
    isSystem: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPermission = {
    id: 'RPERM-00000001',
    roleId: 'ROLE-00000001',
    permissionCode: 'users:read',
    resource: 'users',
    action: 'read',
    scope: 'global' as const,
    createdAt: new Date(),
  };

  beforeEach(() => {
    roleRepository = createMockRoleRepository();
    idGenerator = createMockIdGeneratorPort();

    handler = new CreateRoleHandler(roleRepository, idGenerator);
  });

  describe('execute', () => {
    it('should create role successfully without permissions', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'custom-role',
        'Custom Role',
        'A custom role for testing',
        [],
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('ROLE-00000001');
      roleRepository.create.mockResolvedValue(mockRole as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('ROLE-00000001');
      expect(result.name).toBe('custom-role');
      expect(result.displayName).toBe('Custom Role');
      expect(result.description).toBe('A custom role for testing');
      expect(result.isSystem).toBe(false);
      expect(result.permissions).toHaveLength(0);
    });

    it('should create role with permissions', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'custom-role',
        'Custom Role',
        'Role with permissions',
        [
          { code: 'users:read', scope: 'global' },
          { code: 'accounts:write', scope: 'company' },
        ],
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate
        .mockResolvedValueOnce('ROLE-00000001')
        .mockResolvedValueOnce('RPERM-00000001')
        .mockResolvedValueOnce('RPERM-00000002');
      roleRepository.create.mockResolvedValue(mockRole as any);
      roleRepository.addPermissionToRole
        .mockResolvedValueOnce(mockPermission as any)
        .mockResolvedValueOnce({
          ...mockPermission,
          id: 'RPERM-00000002',
          permissionCode: 'accounts:write',
          resource: 'accounts',
          action: 'write',
          scope: 'company',
        } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.permissions).toHaveLength(2);
      expect(result.permissions![0].code).toBe('users:read');
      expect(result.permissions![0].scope).toBe('global');
      expect(result.permissions![1].code).toBe('accounts:write');
      expect(result.permissions![1].scope).toBe('company');
    });

    it('should generate unique IDs for role and permissions', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'custom-role',
        'Custom Role',
        null,
        [{ code: 'users:read' }],
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate
        .mockResolvedValueOnce('ROLE-00000001')
        .mockResolvedValueOnce('RPERM-00000001');
      roleRepository.create.mockResolvedValue(mockRole as any);
      roleRepository.addPermissionToRole.mockResolvedValue(
        mockPermission as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(idGenerator.generate).toHaveBeenCalledWith('Role');
      expect(idGenerator.generate).toHaveBeenCalledWith('RolePermission');
    });

    it('should throw RoleNameAlreadyExistsError when role name exists', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'existing-role',
        'Existing Role',
        null,
        [],
      );

      roleRepository.findByName.mockResolvedValue(mockRole as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        RoleNameAlreadyExistsError,
      );
      expect(roleRepository.create).not.toHaveBeenCalled();
    });

    it('should set isSystem to false for custom roles', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'custom-role',
        'Custom Role',
        null,
        [],
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('ROLE-00000001');
      roleRepository.create.mockResolvedValue(mockRole as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          isSystem: false,
        }),
      );
    });

    it('should default scope to global when not provided', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'custom-role',
        'Custom Role',
        null,
        [{ code: 'users:read' }], // no scope provided
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate
        .mockResolvedValueOnce('ROLE-00000001')
        .mockResolvedValueOnce('RPERM-00000001');
      roleRepository.create.mockResolvedValue(mockRole as any);
      roleRepository.addPermissionToRole.mockResolvedValue(
        mockPermission as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.addPermissionToRole).toHaveBeenCalledWith(
        'ROLE-00000001',
        expect.objectContaining({
          scope: 'global',
        }),
      );
    });

    it('should parse permission code into resource and action', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'custom-role',
        'Custom Role',
        null,
        [{ code: 'accounts:manage', scope: 'company' }],
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate
        .mockResolvedValueOnce('ROLE-00000001')
        .mockResolvedValueOnce('RPERM-00000001');
      roleRepository.create.mockResolvedValue(mockRole as any);
      roleRepository.addPermissionToRole.mockResolvedValue({
        ...mockPermission,
        permissionCode: 'accounts:manage',
        resource: 'accounts',
        action: 'manage',
        scope: 'company',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.addPermissionToRole).toHaveBeenCalledWith(
        'ROLE-00000001',
        expect.objectContaining({
          permissionCode: 'accounts:manage',
          resource: 'accounts',
          action: 'manage',
        }),
      );
    });

    it('should handle null description', async () => {
      // Arrange
      const command = new CreateRoleCommand(
        'custom-role',
        'Custom Role',
        null,
        [],
      );

      roleRepository.findByName.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('ROLE-00000001');
      roleRepository.create.mockResolvedValue({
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
