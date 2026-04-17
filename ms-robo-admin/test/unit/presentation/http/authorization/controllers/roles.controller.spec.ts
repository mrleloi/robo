import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { setupControllerTest } from '@test/helpers';
import { RolesController } from '@presentation/http/authorization/controllers/roles.controller';
import { CreateRoleCommand } from '@core/application/authorization/commands/create-role/create-role.command';
import { UpdateRoleCommand } from '@core/application/authorization/commands/update-role/update-role.command';
import { DeleteRoleCommand } from '@core/application/authorization/commands/delete-role/delete-role.command';
import { AddPermissionCommand } from '@core/application/authorization/commands/add-permission/add-permission.command';
import { RemovePermissionCommand } from '@core/application/authorization/commands/remove-permission/remove-permission.command';
import { GetRolesQuery } from '@core/application/authorization/queries/get-roles/get-roles.query';
import { GetRoleByIdQuery } from '@core/application/authorization/queries/get-role-by-id/get-role-by-id.query';
import type {
  RoleResult,
  RolePermissionResult,
} from '@core/application/authorization/queries/get-roles/get-roles.result';
import {
  CreateRoleDto,
  UpdateRoleDto,
  AddPermissionDto,
} from '@presentation/http/authorization/dto';

describe('RolesController', () => {
  let controller: RolesController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;

  const mockRoleResult: RoleResult = {
    id: 'ROLE-00001',
    name: 'test-role',
    displayName: 'Test Role',
    description: 'A test role',
    isSystem: false,
    permissions: [
      {
        code: 'users:read',
        resource: 'users',
        action: 'read',
        scope: 'global',
      },
      {
        code: 'users:create',
        resource: 'users',
        action: 'create',
        scope: 'company',
      },
    ],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-02'),
  };

  const mockRoleResultWithoutPerms: RoleResult = {
    ...mockRoleResult,
    permissions: undefined,
  };

  const mockRoleResultWithNullFields: RoleResult = {
    id: 'ROLE-00002',
    name: 'test-role-2',
    displayName: 'Test Role 2',
    description: null,
    isSystem: false,
    permissions: [],
    createdAt: new Date('2024-01-01'),
    updatedAt: null,
  };

  const mockPermissionResult: RolePermissionResult = {
    code: 'accounts:read',
    resource: 'accounts',
    action: 'read',
    scope: 'global',
  };

  beforeEach(async () => {
    const setup = await setupControllerTest(RolesController);
    controller = setup.controller;
    commandBus = setup.commandBus;
    queryBus = setup.queryBus;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new role with all fields', async () => {
      const dto: CreateRoleDto = {
        name: 'compliance-officer',
        displayName: 'Compliance Officer',
        description: 'Handles compliance requirements',
      };

      commandBus.execute.mockResolvedValue(mockRoleResult);

      const result = await controller.create(dto);

      expect(result).toEqual({
        id: mockRoleResult.id,
        name: mockRoleResult.name,
        displayName: mockRoleResult.displayName,
        description: mockRoleResult.description,
        isSystem: mockRoleResult.isSystem,
        permissions: mockRoleResult.permissions,
        createdAt: mockRoleResult.createdAt,
        updatedAt: mockRoleResult.updatedAt,
      });

      expect(commandBus.execute).toHaveBeenCalledWith(
        new CreateRoleCommand(
          'compliance-officer',
          'Compliance Officer',
          'Handles compliance requirements',
          [],
        ),
      );
    });

    it('should create a new role without description', async () => {
      const dto: CreateRoleDto = {
        name: 'test-role',
        displayName: 'Test Role',
      };

      commandBus.execute.mockResolvedValue(mockRoleResult);

      await controller.create(dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new CreateRoleCommand('test-role', 'Test Role', null, []),
      );
    });

    it('should create a new role with initial permissions', async () => {
      const dto: CreateRoleDto = {
        name: 'test-role',
        displayName: 'Test Role',
        description: 'A test role',
        permissions: [
          { code: 'users:read', scope: 'global' },
          { code: 'users:create', scope: 'company' },
        ],
      };

      commandBus.execute.mockResolvedValue(mockRoleResult);

      await controller.create(dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new CreateRoleCommand('test-role', 'Test Role', 'A test role', [
          { code: 'users:read', scope: 'global' },
          { code: 'users:create', scope: 'company' },
        ]),
      );
    });

    it('should create a new role with permissions without scope (defaults to undefined)', async () => {
      const dto: CreateRoleDto = {
        name: 'test-role',
        displayName: 'Test Role',
        permissions: [{ code: 'users:read' }],
      };

      commandBus.execute.mockResolvedValue(mockRoleResult);

      await controller.create(dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new CreateRoleCommand('test-role', 'Test Role', null, [
          { code: 'users:read', scope: undefined },
        ]),
      );
    });

    it('should create a new role with empty permissions array', async () => {
      const dto: CreateRoleDto = {
        name: 'test-role',
        displayName: 'Test Role',
        permissions: [],
      };

      commandBus.execute.mockResolvedValue(mockRoleResult);

      await controller.create(dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new CreateRoleCommand('test-role', 'Test Role', null, []),
      );
    });

    it('should propagate handler errors', async () => {
      const dto: CreateRoleDto = {
        name: 'existing-role',
        displayName: 'Existing Role',
      };

      commandBus.execute.mockRejectedValue(
        new Error('Role name already exists'),
      );

      await expect(controller.create(dto)).rejects.toThrow(
        'Role name already exists',
      );
    });

    it('should propagate unexpected server errors', async () => {
      const dto: CreateRoleDto = {
        name: 'test-role',
        displayName: 'Test Role',
      };

      commandBus.execute.mockRejectedValue(
        new Error('Unexpected server error'),
      );

      await expect(controller.create(dto)).rejects.toThrow(
        'Unexpected server error',
      );
    });
  });

  describe('findAll', () => {
    it('should return all roles without permissions', async () => {
      queryBus.execute.mockResolvedValue([mockRoleResultWithoutPerms]);

      const result = await controller.findAll();

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        id: mockRoleResultWithoutPerms.id,
        name: mockRoleResultWithoutPerms.name,
        displayName: mockRoleResultWithoutPerms.displayName,
        description: mockRoleResultWithoutPerms.description,
        isSystem: mockRoleResultWithoutPerms.isSystem,
        permissions: undefined,
        createdAt: mockRoleResultWithoutPerms.createdAt,
        updatedAt: mockRoleResultWithoutPerms.updatedAt,
      });

      expect(queryBus.execute).toHaveBeenCalledWith(new GetRolesQuery(false));
    });

    it('should return all roles with permissions when includePermissions=true', async () => {
      queryBus.execute.mockResolvedValue([mockRoleResult]);

      const result = await controller.findAll('true');

      expect(result).toHaveLength(1);
      expect(result[0].permissions).toEqual(mockRoleResult.permissions);

      expect(queryBus.execute).toHaveBeenCalledWith(new GetRolesQuery(true));
    });

    it('should return all roles without permissions when includePermissions=false', async () => {
      queryBus.execute.mockResolvedValue([mockRoleResultWithoutPerms]);

      const result = await controller.findAll('false');

      expect(result).toHaveLength(1);
      expect(result[0].permissions).toBeUndefined();

      expect(queryBus.execute).toHaveBeenCalledWith(new GetRolesQuery(false));
    });

    it('should return empty array when no roles found', async () => {
      queryBus.execute.mockResolvedValue([]);

      const result = await controller.findAll();

      expect(result).toEqual([]);
    });

    it('should return multiple roles', async () => {
      const mockRoles: RoleResult[] = [
        mockRoleResult,
        mockRoleResultWithoutPerms,
        mockRoleResultWithNullFields,
      ];

      queryBus.execute.mockResolvedValue(mockRoles);

      const result = await controller.findAll();

      expect(result).toHaveLength(3);
    });

    it('should propagate query errors', async () => {
      queryBus.execute.mockRejectedValue(new Error('Database error'));

      await expect(controller.findAll()).rejects.toThrow('Database error');
    });

    it('should propagate unexpected server errors', async () => {
      queryBus.execute.mockRejectedValue(new Error('Unexpected server error'));

      await expect(controller.findAll()).rejects.toThrow(
        'Unexpected server error',
      );
    });
  });

  describe('findOne', () => {
    it('should return a role by ID with permissions', async () => {
      const id = 'ROLE-00001';
      queryBus.execute.mockResolvedValue(mockRoleResult);

      const result = await controller.findOne(id);

      expect(result).toEqual({
        id: mockRoleResult.id,
        name: mockRoleResult.name,
        displayName: mockRoleResult.displayName,
        description: mockRoleResult.description,
        isSystem: mockRoleResult.isSystem,
        permissions: mockRoleResult.permissions,
        createdAt: mockRoleResult.createdAt,
        updatedAt: mockRoleResult.updatedAt,
      });

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetRoleByIdQuery(id, true),
      );
    });

    it('should return a role by ID with null description', async () => {
      const id = 'ROLE-00002';
      queryBus.execute.mockResolvedValue(mockRoleResultWithNullFields);

      const result = await controller.findOne(id);

      expect(result.description).toBeNull();
      expect(result.updatedAt).toBeNull();
    });

    it('should propagate query errors', async () => {
      const id = 'ROLE-00001';
      queryBus.execute.mockRejectedValue(new Error('Database error'));

      await expect(controller.findOne(id)).rejects.toThrow('Database error');
    });

    it('should propagate unexpected server errors', async () => {
      const id = 'ROLE-00001';
      queryBus.execute.mockRejectedValue(new Error('Unexpected server error'));

      await expect(controller.findOne(id)).rejects.toThrow(
        'Unexpected server error',
      );
    });
  });

  describe('update', () => {
    const roleId = 'ROLE-00001';

    it('should update a role with all fields', async () => {
      const dto: UpdateRoleDto = {
        name: 'updated-role',
        displayName: 'Updated Role',
        description: 'Updated description',
      };

      commandBus.execute.mockResolvedValue(mockRoleResult);

      const result = await controller.update(roleId, dto);

      expect(result).toEqual({
        id: mockRoleResult.id,
        name: mockRoleResult.name,
        displayName: mockRoleResult.displayName,
        description: mockRoleResult.description,
        isSystem: mockRoleResult.isSystem,
        permissions: mockRoleResult.permissions,
        createdAt: mockRoleResult.createdAt,
        updatedAt: mockRoleResult.updatedAt,
      });

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateRoleCommand(
          roleId,
          'updated-role',
          'Updated Role',
          'Updated description',
        ),
      );
    });

    it('should update a role with only name', async () => {
      const dto: UpdateRoleDto = {
        name: 'updated-role',
      };

      commandBus.execute.mockResolvedValue(mockRoleResult);

      await controller.update(roleId, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateRoleCommand(roleId, 'updated-role', undefined, undefined),
      );
    });

    it('should update a role with only displayName', async () => {
      const dto: UpdateRoleDto = {
        displayName: 'Updated Role',
      };

      commandBus.execute.mockResolvedValue(mockRoleResult);

      await controller.update(roleId, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateRoleCommand(roleId, undefined, 'Updated Role', undefined),
      );
    });

    it('should update a role with only description', async () => {
      const dto: UpdateRoleDto = {
        description: 'Updated description',
      };

      commandBus.execute.mockResolvedValue(mockRoleResult);

      await controller.update(roleId, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateRoleCommand(
          roleId,
          undefined,
          undefined,
          'Updated description',
        ),
      );
    });

    it('should update a role with name and displayName', async () => {
      const dto: UpdateRoleDto = {
        name: 'updated-role',
        displayName: 'Updated Role',
      };

      commandBus.execute.mockResolvedValue(mockRoleResult);

      await controller.update(roleId, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateRoleCommand(
          roleId,
          'updated-role',
          'Updated Role',
          undefined,
        ),
      );
    });

    it('should update a role with name and description', async () => {
      const dto: UpdateRoleDto = {
        name: 'updated-role',
        description: 'Updated description',
      };

      commandBus.execute.mockResolvedValue(mockRoleResult);

      await controller.update(roleId, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateRoleCommand(
          roleId,
          'updated-role',
          undefined,
          'Updated description',
        ),
      );
    });

    it('should update a role with displayName and description', async () => {
      const dto: UpdateRoleDto = {
        displayName: 'Updated Role',
        description: 'Updated description',
      };

      commandBus.execute.mockResolvedValue(mockRoleResult);

      await controller.update(roleId, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateRoleCommand(
          roleId,
          undefined,
          'Updated Role',
          'Updated description',
        ),
      );
    });

    it('should update a role with empty dto', async () => {
      const dto: UpdateRoleDto = {};

      commandBus.execute.mockResolvedValue(mockRoleResult);

      await controller.update(roleId, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateRoleCommand(roleId, undefined, undefined, undefined),
      );
    });

    it('should propagate handler errors', async () => {
      const dto: UpdateRoleDto = {
        name: 'existing-role',
      };

      commandBus.execute.mockRejectedValue(
        new Error('Role name already exists'),
      );

      await expect(controller.update(roleId, dto)).rejects.toThrow(
        'Role name already exists',
      );
    });

    it('should propagate unexpected server errors', async () => {
      const dto: UpdateRoleDto = {
        name: 'test-role',
      };

      commandBus.execute.mockRejectedValue(
        new Error('Unexpected server error'),
      );

      await expect(controller.update(roleId, dto)).rejects.toThrow(
        'Unexpected server error',
      );
    });
  });

  describe('remove', () => {
    it('should delete a role', async () => {
      const id = 'ROLE-00001';

      commandBus.execute.mockResolvedValue(undefined);

      await controller.remove(id);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new DeleteRoleCommand(id),
      );
    });

    it('should propagate handler errors', async () => {
      const id = 'ROLE-00001';

      commandBus.execute.mockRejectedValue(new Error('Role not found'));

      await expect(controller.remove(id)).rejects.toThrow('Role not found');
    });

    it('should propagate unexpected server errors', async () => {
      const id = 'ROLE-00001';

      commandBus.execute.mockRejectedValue(
        new Error('Unexpected server error'),
      );

      await expect(controller.remove(id)).rejects.toThrow(
        'Unexpected server error',
      );
    });
  });

  describe('addPermission', () => {
    const roleId = 'ROLE-00001';

    it('should add permission to role with scope', async () => {
      const dto: AddPermissionDto = {
        permissionCode: 'accounts:read',
        scope: 'global',
      };

      commandBus.execute.mockResolvedValue(mockPermissionResult);

      const result = await controller.addPermission(roleId, dto);

      expect(result).toEqual({
        code: mockPermissionResult.code,
        resource: mockPermissionResult.resource,
        action: mockPermissionResult.action,
        scope: mockPermissionResult.scope,
      });

      expect(commandBus.execute).toHaveBeenCalledWith(
        new AddPermissionCommand(roleId, 'accounts:read', 'global'),
      );
    });

    it('should add permission to role without scope (defaults to undefined)', async () => {
      const dto: AddPermissionDto = {
        permissionCode: 'accounts:read',
      };

      commandBus.execute.mockResolvedValue(mockPermissionResult);

      await controller.addPermission(roleId, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new AddPermissionCommand(roleId, 'accounts:read', undefined),
      );
    });

    it('should propagate handler errors', async () => {
      const dto: AddPermissionDto = {
        permissionCode: 'accounts:read',
      };

      commandBus.execute.mockRejectedValue(
        new Error('Permission already exists'),
      );

      await expect(controller.addPermission(roleId, dto)).rejects.toThrow(
        'Permission already exists',
      );
    });

    it('should propagate unexpected server errors', async () => {
      const dto: AddPermissionDto = {
        permissionCode: 'accounts:read',
      };

      commandBus.execute.mockRejectedValue(
        new Error('Unexpected server error'),
      );

      await expect(controller.addPermission(roleId, dto)).rejects.toThrow(
        'Unexpected server error',
      );
    });
  });

  describe('removePermission', () => {
    const roleId = 'ROLE-00001';
    const permissionCode = 'accounts:read';

    it('should remove permission from role', async () => {
      commandBus.execute.mockResolvedValue(undefined);

      await controller.removePermission(roleId, permissionCode);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new RemovePermissionCommand(roleId, permissionCode),
      );
    });

    it('should propagate handler errors', async () => {
      commandBus.execute.mockRejectedValue(new Error('Permission not found'));

      await expect(
        controller.removePermission(roleId, permissionCode),
      ).rejects.toThrow('Permission not found');
    });

    it('should propagate unexpected server errors', async () => {
      commandBus.execute.mockRejectedValue(
        new Error('Unexpected server error'),
      );

      await expect(
        controller.removePermission(roleId, permissionCode),
      ).rejects.toThrow('Unexpected server error');
    });
  });

  describe('toRoleResponse', () => {
    it('should correctly map RoleResult to RoleResponseDto', async () => {
      commandBus.execute.mockResolvedValue(mockRoleResult);

      const dto: CreateRoleDto = {
        name: 'test-role',
        displayName: 'Test Role',
      };

      const result = await controller.create(dto);

      expect(result).toMatchObject({
        id: 'ROLE-00001',
        name: 'test-role',
        displayName: 'Test Role',
        description: 'A test role',
        isSystem: false,
      });
      expect(result).toHaveProperty('createdAt');
      expect(result).toHaveProperty('updatedAt');
    });

    it('should map permissions correctly', async () => {
      queryBus.execute.mockResolvedValue([mockRoleResult]);

      const result = await controller.findAll('true');

      expect(result[0].permissions).toEqual([
        {
          code: 'users:read',
          resource: 'users',
          action: 'read',
          scope: 'global',
        },
        {
          code: 'users:create',
          resource: 'users',
          action: 'create',
          scope: 'company',
        },
      ]);
    });

    it('should handle null description', async () => {
      queryBus.execute.mockResolvedValue([mockRoleResultWithNullFields]);

      const result = await controller.findAll();

      expect(result[0].description).toBeNull();
    });

    it('should handle null updatedAt', async () => {
      queryBus.execute.mockResolvedValue([mockRoleResultWithNullFields]);

      const result = await controller.findAll();

      expect(result[0].updatedAt).toBeNull();
    });

    it('should handle undefined permissions', async () => {
      queryBus.execute.mockResolvedValue([mockRoleResultWithoutPerms]);

      const result = await controller.findAll();

      expect(result[0].permissions).toBeUndefined();
    });

    it('should handle empty permissions array', async () => {
      const mockRoleWithEmptyPerms: RoleResult = {
        ...mockRoleResult,
        permissions: [],
      };

      queryBus.execute.mockResolvedValue([mockRoleWithEmptyPerms]);

      const result = await controller.findAll('true');

      expect(result[0].permissions).toEqual([]);
    });

    it('should map single permission correctly in addPermission', async () => {
      const mockSinglePermission: RolePermissionResult = {
        code: 'accounts:read',
        resource: 'accounts',
        action: 'read',
        scope: 'global',
      };

      commandBus.execute.mockResolvedValue(mockSinglePermission);

      const dto: AddPermissionDto = {
        permissionCode: 'accounts:read',
        scope: 'global',
      };

      const result = await controller.addPermission('ROLE-00001', dto);

      expect(result).toEqual({
        code: 'accounts:read',
        resource: 'accounts',
        action: 'read',
        scope: 'global',
      });
    });
  });

  describe('Edge cases', () => {
    it('should handle role with special characters in name', async () => {
      const dto: CreateRoleDto = {
        name: 'role-with-special_chars.123',
        displayName: 'Special Role',
      };

      const mockSpecialRole: RoleResult = {
        ...mockRoleResult,
        name: 'role-with-special_chars.123',
      };

      commandBus.execute.mockResolvedValue(mockSpecialRole);

      const result = await controller.create(dto);

      expect(result.name).toBe('role-with-special_chars.123');
    });

    it('should handle role with very long description', async () => {
      const longDescription = 'A'.repeat(1000);

      const dto: CreateRoleDto = {
        name: 'test-role',
        displayName: 'Test Role',
        description: longDescription,
      };

      commandBus.execute.mockResolvedValue({
        ...mockRoleResult,
        description: longDescription,
      });

      const result = await controller.create(dto);

      expect(result.description).toBe(longDescription);
    });

    it('should handle role with multiple permissions', async () => {
      const mockRoleWithManyPerms: RoleResult = {
        ...mockRoleResult,
        permissions: [
          {
            code: 'users:read',
            resource: 'users',
            action: 'read',
            scope: 'global',
          },
          {
            code: 'users:create',
            resource: 'users',
            action: 'create',
            scope: 'company',
          },
          {
            code: 'users:update',
            resource: 'users',
            action: 'update',
            scope: 'branch',
          },
          {
            code: 'users:delete',
            resource: 'users',
            action: 'delete',
            scope: 'own',
          },
          {
            code: 'accounts:read',
            resource: 'accounts',
            action: 'read',
            scope: 'global',
          },
        ],
      };

      queryBus.execute.mockResolvedValue([mockRoleWithManyPerms]);

      const result = await controller.findAll('true');

      expect(result[0].permissions).toHaveLength(5);
    });

    it('should handle update with null description', async () => {
      const dto: UpdateRoleDto = {
        description: null,
      };

      const mockUpdatedRole: RoleResult = {
        ...mockRoleResult,
        description: null,
      };

      commandBus.execute.mockResolvedValue(mockUpdatedRole);

      const result = await controller.update('ROLE-00001', dto);

      expect(result.description).toBeNull();
    });

    it('should handle permission with different scopes', async () => {
      const scopes = ['global', 'company', 'branch', 'own'];

      for (const scope of scopes) {
        const mockPermission: RolePermissionResult = {
          code: 'users:read',
          resource: 'users',
          action: 'read',
          scope: scope as any,
        };

        commandBus.execute.mockResolvedValue(mockPermission);

        const dto: AddPermissionDto = {
          permissionCode: 'users:read',
          scope: scope as any,
        };

        const result = await controller.addPermission('ROLE-00001', dto);

        expect(result.scope).toBe(scope);
      }
    });

    it('should handle role ID with various formats', async () => {
      const roleIds = ['ROLE-001', 'ROLE-ABC-123', 'ROLE-with-dashes'];

      for (const id of roleIds) {
        queryBus.execute.mockResolvedValue({ ...mockRoleResult, id });

        const result = await controller.findOne(id);

        expect(result.id).toBe(id);
      }
    });

    it('should handle permissionCode with various formats', async () => {
      const permissionCodes = [
        'users:read',
        'accounts:create',
        'reports:delete:custom',
      ];

      for (const code of permissionCodes) {
        const mockPermission: RolePermissionResult = {
          code,
          resource: code.split(':')[0],
          action: code.split(':')[1],
          scope: 'global',
        };

        commandBus.execute.mockResolvedValue(mockPermission);

        const dto: AddPermissionDto = {
          permissionCode: code,
        };

        const result = await controller.addPermission('ROLE-00001', dto);

        expect(result.code).toBe(code);
      }
    });
  });
});
