import { FindUserByUsernameHandler } from '@core/application/identity/queries/find-user-by-username/find-user-by-username.handler';
import { FindUserByUsernameQuery } from '@core/application/identity/queries/find-user-by-username/find-user-by-username.query';

describe('FindUserByUsernameHandler', () => {
  let handler: FindUserByUsernameHandler;
  let userRepository: any;

  const mockUser = {
    id: 'user-123',
    username: 'johndoe',
    email: 'johndoe@example.com',
    firstName: 'John',
    lastName: 'Doe',
    roleId: 'role-client',
    status: 'active',
    createdAt: new Date('2025-01-01'),
  };

  beforeEach(() => {
    userRepository = {
      findByUsername: jest.fn(),
    };

    handler = new FindUserByUsernameHandler(userRepository);
  });

  describe('execute', () => {
    it('should return user when found', async () => {
      const query = new FindUserByUsernameQuery('johndoe');

      userRepository.findByUsername.mockResolvedValue(mockUser);

      const result = await handler.execute(query);

      expect(result).toEqual(mockUser);
      expect(userRepository.findByUsername).toHaveBeenCalledWith('johndoe');
    });

    it('should return null when user not found', async () => {
      const query = new FindUserByUsernameQuery('nonexistent');

      userRepository.findByUsername.mockResolvedValue(null);

      const result = await handler.execute(query);

      expect(result).toBeNull();
      expect(userRepository.findByUsername).toHaveBeenCalledWith('nonexistent');
    });

    it('should search with exact username', async () => {
      const query = new FindUserByUsernameQuery('JohnDoe');

      userRepository.findByUsername.mockResolvedValue(null);

      await handler.execute(query);

      expect(userRepository.findByUsername).toHaveBeenCalledWith('JohnDoe');
    });

    it('should handle special characters in username', async () => {
      const query = new FindUserByUsernameQuery('john.doe_123');

      userRepository.findByUsername.mockResolvedValue({
        ...mockUser,
        username: 'john.doe_123',
      });

      const result = await handler.execute(query);

      expect(result?.username).toBe('john.doe_123');
      expect(userRepository.findByUsername).toHaveBeenCalledWith(
        'john.doe_123',
      );
    });

    it('should return full user entity when found', async () => {
      const query = new FindUserByUsernameQuery('johndoe');

      const fullUser = {
        ...mockUser,
        deletedAt: null,
        passwordHash: 'hashedpassword',
        createdBy: 'admin',
        updatedBy: null,
      };

      userRepository.findByUsername.mockResolvedValue(fullUser);

      const result = await handler.execute(query);

      expect(result).toEqual(fullUser);
    });
  });
});
