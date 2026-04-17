import { DeleteRoleHandler } from '@core/application/authorization/commands/delete-role/delete-role.handler';
import { DeleteRoleCommand } from '@core/application/authorization/commands/delete-role/delete-role.command';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import {
  RoleNotFoundError,
  CannotDeleteSystemRoleError,
  RoleInUseError,
} from '@core/domain/authorization/errors';

describe('DeleteRoleHandler', () => {
  let handler: DeleteRoleHandler;
  let roleRepository: any;
  let userRepository: any;

  beforeEach(() => {
    roleRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      softDelete: jest.fn(),
    };
    userRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      countByRoleId: jest.fn(),
    };
    handler = new DeleteRoleHandler(roleRepository, userRepository);
  });

  describe('execute', () => {
    it('should delete role successfully when no users assigned', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'CUSTOM_ROLE',
        isSystem: false,
      });

      roleRepository.findById.mockResolvedValue(role);
      userRepository.countByRoleId.mockResolvedValue(0);
      roleRepository.softDelete.mockResolvedValue(undefined);

      const command = new DeleteRoleCommand('role-123');
      await handler.execute(command);

      expect(roleRepository.findById).toHaveBeenCalledWith('role-123');
      expect(userRepository.countByRoleId).toHaveBeenCalledWith('role-123');
      expect(roleRepository.softDelete).toHaveBeenCalledWith('role-123');
    });

    it('should throw RoleNotFoundError when role does not exist', async () => {
      roleRepository.findById.mockResolvedValue(null);

      const command = new DeleteRoleCommand('non-existent-role');

      await expect(handler.execute(command)).rejects.toThrow(RoleNotFoundError);
      expect(userRepository.countByRoleId).not.toHaveBeenCalled();
      expect(roleRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should throw CannotDeleteSystemRoleError when trying to delete system role', async () => {
      const systemRole = TestBuilder.createRole({
        id: 'system-role-id',
        name: 'SUPER_ADMIN',
        isSystem: true,
      });

      roleRepository.findById.mockResolvedValue(systemRole);

      const command = new DeleteRoleCommand('system-role-id');

      await expect(handler.execute(command)).rejects.toThrow(
        CannotDeleteSystemRoleError,
      );
      expect(userRepository.countByRoleId).not.toHaveBeenCalled();
      expect(roleRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should throw RoleInUseError when users are assigned to role', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'CUSTOM_ROLE',
        isSystem: false,
      });

      roleRepository.findById.mockResolvedValue(role);
      userRepository.countByRoleId.mockResolvedValue(5);

      const command = new DeleteRoleCommand('role-123');

      await expect(handler.execute(command)).rejects.toThrow(RoleInUseError);
      expect(roleRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should throw RoleInUseError with correct user count', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'MANAGER',
        isSystem: false,
      });

      roleRepository.findById.mockResolvedValue(role);
      userRepository.countByRoleId.mockResolvedValue(10);

      const command = new DeleteRoleCommand('role-123');

      await expect(handler.execute(command)).rejects.toThrow(
        expect.objectContaining({
          message: expect.stringContaining('10 user(s)'),
        }),
      );
    });

    it('should call validations in correct order', async () => {
      const role = TestBuilder.createRole({
        id: 'role-123',
        name: 'CUSTOM_ROLE',
        isSystem: false,
      });

      roleRepository.findById.mockResolvedValue(role);
      userRepository.countByRoleId.mockResolvedValue(0);
      roleRepository.softDelete.mockResolvedValue(undefined);

      const callOrder: string[] = [];
      roleRepository.findById.mockImplementation(() => {
        callOrder.push('findById');
        return Promise.resolve(role);
      });
      userRepository.countByRoleId.mockImplementation(() => {
        callOrder.push('countByRoleId');
        return Promise.resolve(0);
      });
      roleRepository.softDelete.mockImplementation(() => {
        callOrder.push('softDelete');
        return Promise.resolve(undefined);
      });

      const command = new DeleteRoleCommand('role-123');
      await handler.execute(command);

      expect(callOrder).toEqual(['findById', 'countByRoleId', 'softDelete']);
    });
  });
});
