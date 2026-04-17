import { GetUsersHandler } from '@core/application/identity/queries/get-users/get-users.handler';
import { GetUsersQuery } from '@core/application/identity/queries/get-users/get-users.query';

describe('GetUsersHandler', () => {
  let handler: GetUsersHandler;
  let userRepository: any;

  const mockUsersWithRelations = [
    {
      user: {
        id: 'user-001',
        username: 'johndoe',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        roleId: 'role-client',
        createdAt: new Date('2025-01-01'),
      },
      agent: null,
      client: { id: 'client-001', name: 'John Doe', status: 'active' },
      account: null,
    },
    {
      user: {
        id: 'user-002',
        username: 'janesmith',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane@example.com',
        roleId: 'role-admin',
        createdAt: new Date('2025-01-05'),
      },
      agent: {
        id: 'agent-001',
        name: 'Jane Agent',
        tradeSource: 'web',
        branchId: 'branch-001',
      },
      client: null,
      account: null,
    },
  ];

  beforeEach(() => {
    userRepository = {
      findManyWithPaginationAndRelations: jest.fn(),
    };

    handler = new GetUsersHandler(userRepository);
  });

  describe('execute', () => {
    it('should return users with relations', async () => {
      const query = new GetUsersQuery({ page: 1, limit: 10 });

      userRepository.findManyWithPaginationAndRelations.mockResolvedValue(
        mockUsersWithRelations,
      );

      const result = await handler.execute(query);

      expect(result).toHaveLength(2);
      expect(result[0].user.username).toBe('johndoe');
      expect(result[1].user.username).toBe('janesmith');
      expect(
        userRepository.findManyWithPaginationAndRelations,
      ).toHaveBeenCalledWith({
        paginationOptions: { page: 1, limit: 10 },
        filterOptions: undefined,
        sortOptions: undefined,
      });
    });

    it('should filter by role', async () => {
      const query = new GetUsersQuery(
        { page: 1, limit: 10 },
        { role: 'Admin' },
      );

      const filteredResult = [mockUsersWithRelations[1]];
      userRepository.findManyWithPaginationAndRelations.mockResolvedValue(
        filteredResult,
      );

      const result = await handler.execute(query);

      expect(result).toHaveLength(1);
      expect(result[0].user.username).toBe('janesmith');
      expect(
        userRepository.findManyWithPaginationAndRelations,
      ).toHaveBeenCalledWith({
        paginationOptions: { page: 1, limit: 10 },
        filterOptions: { role: 'Admin' },
        sortOptions: undefined,
      });
    });

    it('should sort users', async () => {
      const query = new GetUsersQuery({ page: 1, limit: 10 }, null, [
        { orderBy: 'createdAt', order: 'DESC' },
      ]);

      userRepository.findManyWithPaginationAndRelations.mockResolvedValue(
        mockUsersWithRelations,
      );

      await handler.execute(query);

      expect(
        userRepository.findManyWithPaginationAndRelations,
      ).toHaveBeenCalledWith({
        paginationOptions: { page: 1, limit: 10 },
        filterOptions: null,
        sortOptions: [{ orderBy: 'createdAt', order: 'DESC' }],
      });
    });

    it('should return empty array when no users found', async () => {
      const query = new GetUsersQuery({ page: 1, limit: 10 });

      userRepository.findManyWithPaginationAndRelations.mockResolvedValue([]);

      const result = await handler.execute(query);

      expect(result).toHaveLength(0);
    });

    it('should handle pagination with different page sizes', async () => {
      const query = new GetUsersQuery({ page: 2, limit: 5 });

      userRepository.findManyWithPaginationAndRelations.mockResolvedValue(
        mockUsersWithRelations,
      );

      await handler.execute(query);

      expect(
        userRepository.findManyWithPaginationAndRelations,
      ).toHaveBeenCalledWith({
        paginationOptions: { page: 2, limit: 5 },
        filterOptions: undefined,
        sortOptions: undefined,
      });
    });

    it('should combine filter and sort options', async () => {
      const query = new GetUsersQuery(
        { page: 1, limit: 20 },
        { role: 'Client' },
        [{ orderBy: 'firstName', order: 'ASC' }],
      );

      userRepository.findManyWithPaginationAndRelations.mockResolvedValue([
        mockUsersWithRelations[0],
      ]);

      const result = await handler.execute(query);

      expect(result).toHaveLength(1);
      expect(
        userRepository.findManyWithPaginationAndRelations,
      ).toHaveBeenCalledWith({
        paginationOptions: { page: 1, limit: 20 },
        filterOptions: { role: 'Client' },
        sortOptions: [{ orderBy: 'firstName', order: 'ASC' }],
      });
    });

    it('should include client relation when present', async () => {
      const query = new GetUsersQuery({ page: 1, limit: 10 });

      userRepository.findManyWithPaginationAndRelations.mockResolvedValue([
        mockUsersWithRelations[0],
      ]);

      const result = await handler.execute(query);

      expect(result[0].client?.name).toBe('John Doe');
      expect(result[0].client?.status).toBe('active');
    });

    it('should include agent relation when present', async () => {
      const query = new GetUsersQuery({ page: 1, limit: 10 });

      userRepository.findManyWithPaginationAndRelations.mockResolvedValue([
        mockUsersWithRelations[1],
      ]);

      const result = await handler.execute(query);

      expect(result[0].agent?.name).toBe('Jane Agent');
      expect(result[0].agent?.branchId).toBe('branch-001');
    });
  });
});
