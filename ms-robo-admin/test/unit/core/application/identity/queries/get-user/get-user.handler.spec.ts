import { GetUserHandler } from '@core/application/identity/queries/get-user/get-user.handler';
import { GetUserQuery } from '@core/application/identity/queries/get-user/get-user.query';
import { UserWithRelations } from '@core/application/identity/ports/user-repository.port';
import {
  createMockUserRepository,
  createMockRoleRepository,
} from '@test/helpers';
import { User } from '@core/domain/identity/entities/user.entity';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('GetUserHandler', () => {
  let handler: GetUserHandler;
  let userRepository: ReturnType<typeof createMockUserRepository>;
  let roleRepository: ReturnType<typeof createMockRoleRepository>;

  const mockUser = User.reconstitute({
    id: 'USR-00000001',
    username: 'testuser',
    password: TEST_PASSWORDS.HASHED_LOWER,
    keycloakSubjectId: null,
    roleId: 'ROLE-00000001',
    firstName: 'Test',
    lastName: 'User',
    companyId: 'COM-00000001',
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const mockUserWithRelations: UserWithRelations = {
    user: mockUser,
    agent: null,
    client: {
      id: 'CLI-00000001',
      name: 'Test Client',
      status: 'active',
    },
    account: null,
  };

  const mockRole = {
    id: 'ROLE-00000001',
    name: 'User',
    displayName: 'User Role',
    permissions: [
      {
        id: 'PERM-00000001',
        roleId: 'ROLE-00000001',
        permissionCode: 'clients:read',
        resource: 'clients',
        action: 'read',
        scope: 'global',
      },
    ],
  };

  beforeEach(() => {
    userRepository = createMockUserRepository();
    roleRepository = createMockRoleRepository();

    handler = new GetUserHandler(userRepository, roleRepository as any);
  });

  describe('execute', () => {
    it('should return user with relations and permissions when found', async () => {
      // Arrange
      const query = new GetUserQuery('USR-00000001');
      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations,
      );
      roleRepository.findByIdWithPermissions.mockResolvedValue(mockRole as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result?.user.id).toBe('USR-00000001');
      expect(result?.user.username).toBe('testuser');
      expect(result?.client).toBeDefined();
      expect(result?.role).toEqual({
        id: 'ROLE-00000001',
        name: 'User',
        displayName: 'User Role',
      });
      expect(result?.permissions).toEqual([
        { code: 'clients:read', scope: 'global' },
      ]);
      expect(userRepository.findByIdWithRelations).toHaveBeenCalledWith(
        'USR-00000001',
      );
      expect(roleRepository.findByIdWithPermissions).toHaveBeenCalledWith(
        'ROLE-00000001',
      );
    });

    it('should return null when user is not found', async () => {
      // Arrange
      const query = new GetUserQuery('USR-99999999');
      userRepository.findByIdWithRelations.mockResolvedValue(null);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeNull();
      expect(userRepository.findByIdWithRelations).toHaveBeenCalledWith(
        'USR-99999999',
      );
      expect(roleRepository.findByIdWithPermissions).not.toHaveBeenCalled();
    });

    it('should return user without role/permissions when role not found', async () => {
      // Arrange
      const query = new GetUserQuery('USR-00000001');
      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations,
      );
      roleRepository.findByIdWithPermissions.mockResolvedValue(null);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result?.user.id).toBe('USR-00000001');
      expect(result?.role).toBeUndefined();
      expect(result?.permissions).toBeUndefined();
    });
  });
});
