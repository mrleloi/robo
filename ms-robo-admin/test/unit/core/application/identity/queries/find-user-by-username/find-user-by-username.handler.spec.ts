import { FindUserByUsernameHandler } from '@core/application/identity/queries/find-user-by-username/find-user-by-username.handler';
import { FindUserByUsernameQuery } from '@core/application/identity/queries/find-user-by-username/find-user-by-username.query';
import { createMockUserRepository } from '@test/helpers';
import { User } from '@core/domain/identity/entities/user.entity';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('FindUserByUsernameHandler', () => {
  let handler: FindUserByUsernameHandler;
  let userRepository: ReturnType<typeof createMockUserRepository>;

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

  beforeEach(() => {
    userRepository = createMockUserRepository();

    handler = new FindUserByUsernameHandler(userRepository);
  });

  describe('execute', () => {
    it('should return user when found by username', async () => {
      // Arrange
      const query = new FindUserByUsernameQuery('testuser');
      userRepository.findByUsername.mockResolvedValue(mockUser);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result?.id).toBe('USR-00000001');
      expect(result?.username).toBe('testuser');
      expect(userRepository.findByUsername).toHaveBeenCalledWith('testuser');
    });

    it('should return null when user is not found', async () => {
      // Arrange
      const query = new FindUserByUsernameQuery('nonexistent');
      userRepository.findByUsername.mockResolvedValue(null);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeNull();
      expect(userRepository.findByUsername).toHaveBeenCalledWith('nonexistent');
    });

    it('should handle case-sensitive usernames', async () => {
      // Arrange
      const query = new FindUserByUsernameQuery('TestUser');
      userRepository.findByUsername.mockResolvedValue(null);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeNull();
      expect(userRepository.findByUsername).toHaveBeenCalledWith('TestUser');
    });

    it('should handle special characters in username', async () => {
      // Arrange
      const specialUser = User.reconstitute({
        ...mockUser,
        username: 'test.user_123',
      });
      const query = new FindUserByUsernameQuery('test.user_123');
      userRepository.findByUsername.mockResolvedValue(specialUser);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result?.username).toBe('test.user_123');
      expect(userRepository.findByUsername).toHaveBeenCalledWith(
        'test.user_123',
      );
    });

    it('should propagate repository errors', async () => {
      // Arrange
      const query = new FindUserByUsernameQuery('testuser');
      const error = new Error('Database connection failed');
      userRepository.findByUsername.mockRejectedValue(error);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        'Database connection failed',
      );
    });
  });
});
