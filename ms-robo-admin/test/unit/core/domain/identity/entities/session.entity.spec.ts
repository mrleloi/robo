import { Session } from '@core/domain/identity/entities/session.entity';
import { User } from '@core/domain/identity/entities/user.entity';

// Test fixture values - not real credentials
const TEST_HASHED_PASSWORD = 'hashedpassword'; // NOSONAR

describe('Session', () => {
  const mockUser = User.reconstitute({
    id: 'USR001',
    username: 'testuser',
    password: TEST_HASHED_PASSWORD,
    keycloakSubjectId: null,
    roleId: 'ROLE001',
    firstName: 'John',
    lastName: 'Doe',
    companyId: 'COMP001',
    contactId: 'CONT001',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-02'),
  });

  describe('reconstitute', () => {
    it('should create a Session from persistence data', () => {
      // Arrange
      const props = {
        id: 'SES001',
        user: mockUser,
        hash: 'session-hash-123',
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-02'),
        deletedAt: undefined,
      };

      // Act
      const session = Session.reconstitute(props);

      // Assert
      expect(session.id).toBe('SES001');
      expect(session.user).toBe(mockUser);
      expect(session.hash).toBe('session-hash-123');
      expect(session.createdAt).toEqual(new Date('2024-01-01'));
      expect(session.updatedAt).toEqual(new Date('2024-01-02'));
      expect(session.deletedAt).toBeUndefined();
    });

    it('should handle deleted session', () => {
      // Arrange
      const props = {
        id: 'SES001',
        user: mockUser,
        hash: 'session-hash-123',
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-02'),
        deletedAt: new Date('2024-01-03'),
      };

      // Act
      const session = Session.reconstitute(props);

      // Assert
      expect(session.deletedAt).toEqual(new Date('2024-01-03'));
    });
  });

  describe('create', () => {
    it('should create session data for persistence', () => {
      // Act
      const sessionData = Session.create({
        user: mockUser,
        hash: 'new-session-hash',
      });

      // Assert
      expect(sessionData.user).toBe(mockUser);
      expect(sessionData.hash).toBe('new-session-hash');
      expect((sessionData as any).id).toBeUndefined();
      expect((sessionData as any).createdAt).toBeUndefined();
      expect((sessionData as any).updatedAt).toBeUndefined();
    });
  });

  describe('isValid', () => {
    it('should return true for active session', () => {
      // Arrange
      const session = Session.reconstitute({
        id: 'SES001',
        user: mockUser,
        hash: 'hash',
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: undefined,
      });

      // Act & Assert
      expect(session.isValid()).toBe(true);
    });

    it('should return false for deleted session', () => {
      // Arrange
      const session = Session.reconstitute({
        id: 'SES001',
        user: mockUser,
        hash: 'hash',
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: new Date(),
      });

      // Act & Assert
      expect(session.isValid()).toBe(false);
    });
  });

  describe('isDeleted', () => {
    it('should return false when deletedAt is undefined', () => {
      // Arrange
      const session = Session.reconstitute({
        id: 'SES001',
        user: mockUser,
        hash: 'hash',
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: undefined,
      });

      // Act & Assert
      expect(session.isDeleted()).toBe(false);
    });

    it('should return true when deletedAt is set', () => {
      // Arrange
      const session = Session.reconstitute({
        id: 'SES001',
        user: mockUser,
        hash: 'hash',
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: new Date(),
      });

      // Act & Assert
      expect(session.isDeleted()).toBe(true);
    });
  });

  describe('belongsTo', () => {
    it('should return true when userId matches', () => {
      // Arrange
      const session = Session.reconstitute({
        id: 'SES001',
        user: mockUser,
        hash: 'hash',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Act & Assert
      expect(session.belongsTo('USR001')).toBe(true);
    });

    it('should return false when userId does not match', () => {
      // Arrange
      const session = Session.reconstitute({
        id: 'SES001',
        user: mockUser,
        hash: 'hash',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Act & Assert
      expect(session.belongsTo('USR999')).toBe(false);
    });
  });
});
