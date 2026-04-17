import { DeleteRoleHandler } from './delete-role.handler';
import { DeleteRoleCommand } from './delete-role.command';
import { RoleRepository } from '@persistence/repositories/abstracts';
import { UserRepository } from '@persistence/repositories/abstracts';
import {
  RoleNotFoundError,
  CannotDeleteSystemRoleError,
  RoleInUseError,
} from '@core/domain/authorization/errors';

describe('DeleteRoleHandler', () => {
  let handler: DeleteRoleHandler;
  let roleRepository: jest.Mocked<RoleRepository>;
  let userRepository: jest.Mocked<UserRepository>;

  const mockRole = {
    id: 'ROLE-00000001',
    name: 'TestRole',
    displayName: 'Test Role',
    description: 'A test role',
    isSystem: false,
    userType: 'client' as const,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockSystemRole = {
    id: 'ROLE-00000002',
    name: 'SystemAdmin',
    displayName: 'System Administrator',
    description: 'System administrator role',
    isSystem: true,
    userType: 'admin' as const,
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

    userRepository = {
      create: jest.fn(),
      findManyWithPagination: jest.fn(),
      findById: jest.fn(),
      findByIds: jest.fn(),
      findByUsername: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      countByRoleId: jest.fn(),
    } as jest.Mocked<UserRepository>;

    handler = new DeleteRoleHandler(roleRepository, userRepository);
  });

  describe('execute', () => {
    it('should delete role successfully when role exists and has no users', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-00000001');

      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.countByRoleId.mockResolvedValue(0);
      roleRepository.softDelete.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(roleRepository.findById).toHaveBeenCalledWith('ROLE-00000001');
      expect(userRepository.countByRoleId).toHaveBeenCalledWith(
        'ROLE-00000001',
      );
      expect(roleRepository.softDelete).toHaveBeenCalledWith('ROLE-00000001');
    });

    it('should throw RoleNotFoundError when role does not exist', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-NONEXISTENT');

      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(RoleNotFoundError);
      expect(roleRepository.findById).toHaveBeenCalledWith('ROLE-NONEXISTENT');
      expect(userRepository.countByRoleId).not.toHaveBeenCalled();
      expect(roleRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should throw CannotDeleteSystemRoleError when trying to delete a system role', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-00000002');

      roleRepository.findById.mockResolvedValue(mockSystemRole as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        CannotDeleteSystemRoleError,
      );
      expect(roleRepository.findById).toHaveBeenCalledWith('ROLE-00000002');
      expect(userRepository.countByRoleId).not.toHaveBeenCalled();
      expect(roleRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should throw RoleInUseError when role has users assigned', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-00000001');

      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.countByRoleId.mockResolvedValue(5);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(RoleInUseError);
      expect(roleRepository.findById).toHaveBeenCalledWith('ROLE-00000001');
      expect(userRepository.countByRoleId).toHaveBeenCalledWith(
        'ROLE-00000001',
      );
      expect(roleRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should verify correct order of operations', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-00000001');
      const callOrder: string[] = [];

      roleRepository.findById.mockImplementation(async () => {
        callOrder.push('findById');
        return mockRole as any;
      });
      userRepository.countByRoleId.mockImplementation(async () => {
        callOrder.push('countByRoleId');
        return 0;
      });
      roleRepository.softDelete.mockImplementation(async () => {
        callOrder.push('softDelete');
      });

      // Act
      await handler.execute(command);

      // Assert
      expect(callOrder).toEqual(['findById', 'countByRoleId', 'softDelete']);
    });

    it('should not check user count when role is a system role', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-00000002');

      roleRepository.findById.mockResolvedValue(mockSystemRole as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        CannotDeleteSystemRoleError,
      );
      expect(userRepository.countByRoleId).not.toHaveBeenCalled();
    });

    it('should handle role with exactly one user assigned', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-00000001');

      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.countByRoleId.mockResolvedValue(1);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(RoleInUseError);
      expect(roleRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should return void on successful deletion', async () => {
      // Arrange
      const command = new DeleteRoleCommand('ROLE-00000001');

      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.countByRoleId.mockResolvedValue(0);
      roleRepository.softDelete.mockResolvedValue(undefined);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeUndefined();
    });
  });
});
