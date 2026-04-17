import { AddPermissionHandler } from '@core/application/authorization/commands/add-permission/add-permission.handler';
import { AddPermissionCommand } from '@core/application/authorization/commands/add-permission/add-permission.command';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import {
  RoleNotFoundError,
  InvalidPermissionCodeError,
} from '@core/domain/authorization/errors';

describe('AddPermissionHandler', () => {
  let handler: AddPermissionHandler;
  let roleRepository: any;
  let idGenerator: IdGeneratorPort;
  let mockGenerate: jest.Mock;

  beforeEach(() => {
    mockGenerate = jest.fn();
    roleRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      addPermissionToRole: jest.fn(),
    };
    idGenerator = {
      generate: mockGenerate,
      generateBatch: jest.fn(),
    } as unknown as IdGeneratorPort;
    handler = new AddPermissionHandler(roleRepository, idGenerator);
  });

  describe('execute', () => {
    it('should add permission to role successfully with global scope', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
      });
      const savedPermission = {
        id: 'rperm-1',
        roleId: 'role-123',
        permissionCode: 'user:create',
        resource: 'user',
        action: 'create',
        scope: 'global',
        createdAt: new Date(),
      };

      roleRepository.findById.mockResolvedValue(role);
      mockGenerate.mockResolvedValue('rperm-1');
      roleRepository.addPermissionToRole.mockResolvedValue(savedPermission);

      const command = new AddPermissionCommand('role-123', 'user:create');
      const result = await handler.execute(command);

      expect(roleRepository.findById).toHaveBeenCalledWith('role-123');
      expect(mockGenerate).toHaveBeenCalledWith('RPERM');
      expect(roleRepository.addPermissionToRole).toHaveBeenCalledWith(
        'role-123',
        {
          id: 'rperm-1',
          permissionCode: 'user:create',
          resource: 'user',
          action: 'create',
          scope: 'global',
        },
      );
      expect(result).toEqual({
        code: 'user:create',
        resource: 'user',
        action: 'create',
        scope: 'global',
      });
    });

    it('should add permission with company scope', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'MANAGER',
      });
      const savedPermission = {
        id: 'rperm-2',
        roleId: 'role-123',
        permissionCode: 'order:approve',
        resource: 'order',
        action: 'approve',
        scope: 'company',
        createdAt: new Date(),
      };

      roleRepository.findById.mockResolvedValue(role);
      mockGenerate.mockResolvedValue('rperm-2');
      roleRepository.addPermissionToRole.mockResolvedValue(savedPermission);

      const command = new AddPermissionCommand(
        'role-123',
        'order:approve',
        'company',
      );
      const result = await handler.execute(command);

      expect(roleRepository.addPermissionToRole).toHaveBeenCalledWith(
        'role-123',
        {
          id: 'rperm-2',
          permissionCode: 'order:approve',
          resource: 'order',
          action: 'approve',
          scope: 'company',
        },
      );
      expect(result.scope).toBe('company');
    });

    it('should add permission with own scope', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'USER',
      });
      const savedPermission = {
        id: 'rperm-3',
        roleId: 'role-123',
        permissionCode: 'profile:update',
        resource: 'profile',
        action: 'update',
        scope: 'own',
        createdAt: new Date(),
      };

      roleRepository.findById.mockResolvedValue(role);
      mockGenerate.mockResolvedValue('rperm-3');
      roleRepository.addPermissionToRole.mockResolvedValue(savedPermission);

      const command = new AddPermissionCommand(
        'role-123',
        'profile:update',
        'own',
      );
      const result = await handler.execute(command);

      expect(result.scope).toBe('own');
    });

    it('should throw RoleNotFoundError when role does not exist', async () => {
      roleRepository.findById.mockResolvedValue(null);

      const command = new AddPermissionCommand(
        'non-existent-role',
        'user:read',
      );

      await expect(handler.execute(command)).rejects.toThrow(RoleNotFoundError);
      expect(mockGenerate).not.toHaveBeenCalled();
      expect(roleRepository.addPermissionToRole).not.toHaveBeenCalled();
    });

    it('should throw InvalidPermissionCodeError for invalid permission code format', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
      });
      roleRepository.findById.mockResolvedValue(role);

      const command = new AddPermissionCommand('role-123', 'invalidformat');

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidPermissionCodeError,
      );
      expect(roleRepository.addPermissionToRole).not.toHaveBeenCalled();
    });

    it('should throw InvalidPermissionCodeError for empty resource', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
      });
      roleRepository.findById.mockResolvedValue(role);

      const command = new AddPermissionCommand('role-123', ':read');

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidPermissionCodeError,
      );
    });

    it('should throw InvalidPermissionCodeError for empty action', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
      });
      roleRepository.findById.mockResolvedValue(role);

      const command = new AddPermissionCommand('role-123', 'user:');

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidPermissionCodeError,
      );
    });

    it('should parse complex permission codes correctly', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
      });
      const savedPermission = {
        id: 'rperm-4',
        roleId: 'role-123',
        permissionCode: 'withdraw-request:approve',
        resource: 'withdraw-request',
        action: 'approve',
        scope: 'global',
        createdAt: new Date(),
      };

      roleRepository.findById.mockResolvedValue(role);
      mockGenerate.mockResolvedValue('rperm-4');
      roleRepository.addPermissionToRole.mockResolvedValue(savedPermission);

      const command = new AddPermissionCommand(
        'role-123',
        'withdraw-request:approve',
      );
      const result = await handler.execute(command);

      expect(result.resource).toBe('withdraw-request');
      expect(result.action).toBe('approve');
    });

    it('should default to global scope when not specified', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
      });
      const savedPermission = {
        id: 'rperm-5',
        roleId: 'role-123',
        permissionCode: 'report:view',
        resource: 'report',
        action: 'view',
        scope: 'global',
        createdAt: new Date(),
      };

      roleRepository.findById.mockResolvedValue(role);
      mockGenerate.mockResolvedValue('rperm-5');
      roleRepository.addPermissionToRole.mockResolvedValue(savedPermission);

      const command = new AddPermissionCommand('role-123', 'report:view');
      const result = await handler.execute(command);

      expect(result.scope).toBe('global');
    });
  });
});
