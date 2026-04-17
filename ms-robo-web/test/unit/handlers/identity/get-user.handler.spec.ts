import { GetUserHandler } from '@core/application/identity/queries/get-user/get-user.handler';
import { GetUserQuery } from '@core/application/identity/queries/get-user/get-user.query';

describe('GetUserHandler', () => {
  let handler: GetUserHandler;
  let userRepository: any;

  const mockUserWithRelations = {
    user: {
      id: 'user-123',
      username: 'johndoe',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      roleId: 'role-123',
      createdAt: new Date('2025-01-01'),
      updatedAt: new Date('2025-01-15'),
    },
    agent: null,
    client: {
      id: 'client-123',
      name: 'John Doe',
      shortName: 'JD',
      status: 'active',
    },
    account: {
      id: 'ACC-00000001',
      name: 'John Doe Account',
      accountGroupId: 'group-123',
      status: 'active',
    },
  };

  beforeEach(() => {
    userRepository = {
      findByIdWithRelations: jest.fn(),
    };

    handler = new GetUserHandler(userRepository);
  });

  describe('execute', () => {
    it('should return user with relations when found', async () => {
      const query = new GetUserQuery('user-123');

      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations,
      );

      const result = await handler.execute(query);

      expect(result).toBe(mockUserWithRelations);
      expect(result?.user.id).toBe('user-123');
      expect(result?.user.username).toBe('johndoe');
      expect(userRepository.findByIdWithRelations).toHaveBeenCalledWith(
        'user-123',
      );
    });

    it('should return null when user not found', async () => {
      const query = new GetUserQuery('nonexistent-user');

      userRepository.findByIdWithRelations.mockResolvedValue(null);

      const result = await handler.execute(query);

      expect(result).toBeNull();
      expect(userRepository.findByIdWithRelations).toHaveBeenCalledWith(
        'nonexistent-user',
      );
    });

    it('should include client info when present', async () => {
      const query = new GetUserQuery('user-123');

      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations,
      );

      const result = await handler.execute(query);

      expect(result?.client?.name).toBe('John Doe');
      expect(result?.client?.status).toBe('active');
    });

    it('should include account info when present', async () => {
      const query = new GetUserQuery('user-123');

      userRepository.findByIdWithRelations.mockResolvedValue(
        mockUserWithRelations,
      );

      const result = await handler.execute(query);

      expect(result?.account?.id).toBe('ACC-00000001');
      expect(result?.account?.accountGroupId).toBe('group-123');
    });

    it('should handle user with agent relation', async () => {
      const query = new GetUserQuery('user-456');

      const agentUser = {
        user: {
          id: 'user-456',
          username: 'agentalice',
          firstName: 'Alice',
          lastName: 'Agent',
        },
        agent: {
          id: 'agent-001',
          name: 'Alice Agent',
          shortName: 'AA',
          tradeSource: 'web',
          branchId: 'branch-001',
        },
        client: null,
        account: null,
      };

      userRepository.findByIdWithRelations.mockResolvedValue(agentUser);

      const result = await handler.execute(query);

      expect(result?.agent?.name).toBe('Alice Agent');
      expect(result?.agent?.branchId).toBe('branch-001');
      expect(result?.client).toBeNull();
    });
  });
});
