import { GetUsersHandler } from '@core/application/identity/queries/get-users/get-users.handler';
import { GetUsersQuery } from '@core/application/identity/queries/get-users/get-users.query';
import { UserWithRelations } from '@core/application/identity/ports/user-repository.port';
import { createMockUserRepository } from '@test/helpers';
import { User } from '@core/domain/identity/entities/user.entity';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('GetUsersHandler', () => {
  let handler: GetUsersHandler;
  let userRepository: ReturnType<typeof createMockUserRepository>;

  const mockUsers = [
    User.reconstitute({
      id: 'USR-00000001',
      username: 'user1',
      password: TEST_PASSWORDS.HASHED_LOWER,
      keycloakSubjectId: null,
      roleId: 'ROLE-00000001',
      firstName: 'User',
      lastName: 'One',
      companyId: 'COM-00000001',
      createdAt: new Date(),
      updatedAt: new Date(),
    }),
    User.reconstitute({
      id: 'USR-00000002',
      username: 'user2',
      password: TEST_PASSWORDS.HASHED_LOWER,
      keycloakSubjectId: null,
      roleId: 'ROLE-00000005',
      firstName: 'User',
      lastName: 'Two',
      companyId: 'COM-00000001',
      createdAt: new Date(),
      updatedAt: new Date(),
    }),
  ];

  const mockUsersWithRelations: UserWithRelations[] = [
    {
      user: mockUsers[0],
      agent: null,
      client: {
        id: 'CLI-00000001',
        name: 'Test Client',
        status: 'active',
      },
      account: null,
    },
    {
      user: mockUsers[1],
      agent: null,
      client: null,
      account: null,
    },
  ];

  beforeEach(() => {
    userRepository = createMockUserRepository();

    handler = new GetUsersHandler(userRepository);
  });

  describe('execute', () => {
    it('should return users with relations and pagination options', async () => {
      // Arrange
      const query = new GetUsersQuery({ page: 1, limit: 10 });
      userRepository.findManyWithPaginationAndRelations.mockResolvedValue(
        mockUsersWithRelations,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].user.username).toBe('user1');
      expect(result[1].user.username).toBe('user2');
      expect(
        userRepository.findManyWithPaginationAndRelations,
      ).toHaveBeenCalledWith({
        paginationOptions: { page: 1, limit: 10 },
        filterOptions: undefined,
        sortOptions: undefined,
      });
    });

    it('should pass filter options to repository', async () => {
      // Arrange
      const query = new GetUsersQuery(
        { page: 1, limit: 10 },
        { role: 'admin' },
      );
      userRepository.findManyWithPaginationAndRelations.mockResolvedValue([
        mockUsersWithRelations[1],
      ]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].user.roleId).toBe('ROLE-00000005');
      expect(
        userRepository.findManyWithPaginationAndRelations,
      ).toHaveBeenCalledWith({
        paginationOptions: { page: 1, limit: 10 },
        filterOptions: { role: 'admin' },
        sortOptions: undefined,
      });
    });

    it('should pass sort options to repository', async () => {
      // Arrange
      const query = new GetUsersQuery({ page: 1, limit: 10 }, null, [
        { orderBy: 'username', order: 'ASC' },
      ]);
      userRepository.findManyWithPaginationAndRelations.mockResolvedValue(
        mockUsersWithRelations,
      );

      // Act
      await handler.execute(query);

      // Assert
      expect(
        userRepository.findManyWithPaginationAndRelations,
      ).toHaveBeenCalledWith({
        paginationOptions: { page: 1, limit: 10 },
        filterOptions: null,
        sortOptions: [{ orderBy: 'username', order: 'ASC' }],
      });
    });

    it('should return empty array when no users found', async () => {
      // Arrange
      const query = new GetUsersQuery({ page: 1, limit: 10 });
      userRepository.findManyWithPaginationAndRelations.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle multiple sort options', async () => {
      // Arrange
      const query = new GetUsersQuery({ page: 1, limit: 10 }, null, [
        { orderBy: 'lastName', order: 'ASC' },
        { orderBy: 'firstName', order: 'DESC' },
      ]);
      userRepository.findManyWithPaginationAndRelations.mockResolvedValue(
        mockUsersWithRelations,
      );

      // Act
      await handler.execute(query);

      // Assert
      expect(
        userRepository.findManyWithPaginationAndRelations,
      ).toHaveBeenCalledWith({
        paginationOptions: { page: 1, limit: 10 },
        filterOptions: null,
        sortOptions: [
          { orderBy: 'lastName', order: 'ASC' },
          { orderBy: 'firstName', order: 'DESC' },
        ],
      });
    });

    it('should handle different page sizes', async () => {
      // Arrange
      const query = new GetUsersQuery({ page: 2, limit: 5 });
      userRepository.findManyWithPaginationAndRelations.mockResolvedValue(
        mockUsersWithRelations,
      );

      // Act
      await handler.execute(query);

      // Assert
      expect(
        userRepository.findManyWithPaginationAndRelations,
      ).toHaveBeenCalledWith({
        paginationOptions: { page: 2, limit: 5 },
        filterOptions: undefined,
        sortOptions: undefined,
      });
    });
  });
});
