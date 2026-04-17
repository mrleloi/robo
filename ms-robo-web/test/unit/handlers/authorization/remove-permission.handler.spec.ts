import { RemovePermissionHandler } from '@core/application/authorization/commands/remove-permission/remove-permission.handler';
import { RemovePermissionCommand } from '@core/application/authorization/commands/remove-permission/remove-permission.command';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { RoleNotFoundError } from '@core/domain/authorization/errors';

describe('RemovePermissionHandler', () => {
  let handler: RemovePermissionHandler;
  let roleRepository: any;

  beforeEach(() => {
    roleRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      removePermissionFromRole: jest.fn(),
    };
    handler = new RemovePermissionHandler(roleRepository);
  });

  describe('execute', () => {
    it('should remove permission from role successfully', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
      });

      roleRepository.findById.mockResolvedValue(role);
      roleRepository.removePermissionFromRole.mockResolvedValue(undefined);

      const command = new RemovePermissionCommand('role-123', 'user:create');
      await handler.execute(command);

      expect(roleRepository.findById).toHaveBeenCalledWith('role-123');
      expect(roleRepository.removePermissionFromRole).toHaveBeenCalledWith(
        'role-123',
        'user:create',
      );
    });

    it('should throw RoleNotFoundError when role does not exist', async () => {
      roleRepository.findById.mockResolvedValue(null);

      const command = new RemovePermissionCommand(
        'non-existent-role',
        'user:read',
      );

      await expect(handler.execute(command)).rejects.toThrow(RoleNotFoundError);
      expect(roleRepository.removePermissionFromRole).not.toHaveBeenCalled();
    });

    it('should remove permission with complex code', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'MANAGER',
      });

      roleRepository.findById.mockResolvedValue(role);
      roleRepository.removePermissionFromRole.mockResolvedValue(undefined);

      const command = new RemovePermissionCommand(
        'role-123',
        'withdraw-request:approve',
      );
      await handler.execute(command);

      expect(roleRepository.removePermissionFromRole).toHaveBeenCalledWith(
        'role-123',
        'withdraw-request:approve',
      );
    });

    it('should handle multiple permission removals on same role', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
      });

      roleRepository.findById.mockResolvedValue(role);
      roleRepository.removePermissionFromRole.mockResolvedValue(undefined);

      const command1 = new RemovePermissionCommand('role-123', 'user:create');
      const command2 = new RemovePermissionCommand('role-123', 'user:delete');

      await handler.execute(command1);
      await handler.execute(command2);

      expect(roleRepository.removePermissionFromRole).toHaveBeenCalledTimes(2);
      expect(roleRepository.removePermissionFromRole).toHaveBeenNthCalledWith(
        1,
        'role-123',
        'user:create',
      );
      expect(roleRepository.removePermissionFromRole).toHaveBeenNthCalledWith(
        2,
        'role-123',
        'user:delete',
      );
    });

    it('should verify role existence before removing permission', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
      });

      const callOrder: string[] = [];
      roleRepository.findById.mockImplementation(() => {
        callOrder.push('findById');
        return Promise.resolve(role);
      });
      roleRepository.removePermissionFromRole.mockImplementation(() => {
        callOrder.push('removePermissionFromRole');
        return Promise.resolve(undefined);
      });

      const command = new RemovePermissionCommand('role-123', 'user:read');
      await handler.execute(command);

      expect(callOrder).toEqual(['findById', 'removePermissionFromRole']);
    });
  });
});
