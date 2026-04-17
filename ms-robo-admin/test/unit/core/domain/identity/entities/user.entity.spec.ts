import { User } from '@core/domain/identity/entities/user.entity';

// Test fixture values - not real credentials
const TEST_HASHED_PASSWORD = 'hashedpassword'; // NOSONAR

describe('User', () => {
  const baseProps = {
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
  };

  describe('reconstitute', () => {
    it('should create a User from persistence data', () => {
      // Act
      const user = User.reconstitute(baseProps);

      // Assert
      expect(user.id).toBe('USR001');
      expect(user.username).toBe('testuser');
      expect(user.password).toBe(TEST_HASHED_PASSWORD);
      expect(user.roleId).toBe('ROLE001');
      expect(user.firstName).toBe('John');
      expect(user.lastName).toBe('Doe');
      expect(user.companyId).toBe('COMP001');
      expect(user.contactId).toBe('CONT001');
      expect(user.createdAt).toEqual(new Date('2024-01-01'));
      expect(user.updatedAt).toEqual(new Date('2024-01-02'));
      expect(user.deletedAt).toBeUndefined();
    });

    it('should handle deleted user', () => {
      // Arrange
      const props = {
        ...baseProps,
        deletedAt: new Date('2024-01-03'),
      };

      // Act
      const user = User.reconstitute(props);

      // Assert
      expect(user.deletedAt).toEqual(new Date('2024-01-03'));
    });

    it('should handle null optional fields', () => {
      // Arrange
      const props = {
        ...baseProps,
        firstName: null,
        lastName: null,
        contactId: null,
      };

      // Act
      const user = User.reconstitute(props);

      // Assert
      expect(user.firstName).toBeNull();
      expect(user.lastName).toBeNull();
      expect(user.contactId).toBeNull();
    });
  });

  describe('create', () => {
    it('should create user data for persistence with all fields', () => {
      // Arrange
      const createProps = {
        username: 'newuser',
        password: TEST_HASHED_PASSWORD,
        roleId: 'ROLE001',
        firstName: 'Jane',
        lastName: 'Smith',
        companyId: 'COMP001',
        contactId: 'CONT002',
      };

      // Act
      const userData = User.create(createProps);

      // Assert
      expect(userData.username).toBe('newuser');
      expect(userData.password).toBe(TEST_HASHED_PASSWORD);
      expect(userData.roleId).toBe('ROLE001');
      expect(userData.firstName).toBe('Jane');
      expect(userData.lastName).toBe('Smith');
      expect(userData.companyId).toBe('COMP001');
      expect(userData.contactId).toBe('CONT002');
      expect((userData as any).id).toBeUndefined();
      expect((userData as any).createdAt).toBeUndefined();
      expect((userData as any).updatedAt).toBeUndefined();
    });

    it('should default null for optional fields when undefined', () => {
      // Arrange
      const createProps = {
        username: 'newuser',
        roleId: 'ROLE001',
        companyId: 'COMP001',
      };

      // Act
      const userData = User.create(createProps);

      // Assert
      expect(userData.firstName).toBeNull();
      expect(userData.lastName).toBeNull();
      expect(userData.contactId).toBeNull();
      expect(userData.password).toBeUndefined();
    });

    it('should default null for optional fields when null', () => {
      // Arrange
      const createProps = {
        username: 'newuser',
        roleId: 'ROLE001',
        companyId: 'COMP001',
        firstName: null,
        lastName: null,
        contactId: null,
      };

      // Act
      const userData = User.create(createProps);

      // Assert
      expect(userData.firstName).toBeNull();
      expect(userData.lastName).toBeNull();
      expect(userData.contactId).toBeNull();
    });
  });

  describe('fullName getter', () => {
    it('should return full name when both first and last name are provided', () => {
      // Arrange
      const user = User.reconstitute(baseProps);

      // Act & Assert
      expect(user.fullName).toBe('John Doe');
    });

    it('should return first name only when last name is null', () => {
      // Arrange
      const user = User.reconstitute({
        ...baseProps,
        lastName: null,
      });

      // Act & Assert
      expect(user.fullName).toBe('John');
    });

    it('should return last name only when first name is null', () => {
      // Arrange
      const user = User.reconstitute({
        ...baseProps,
        firstName: null,
      });

      // Act & Assert
      expect(user.fullName).toBe('Doe');
    });

    it('should return username when both names are null', () => {
      // Arrange
      const user = User.reconstitute({
        ...baseProps,
        firstName: null,
        lastName: null,
      });

      // Act & Assert
      expect(user.fullName).toBe('testuser');
    });

    it('should return username when both names are undefined', () => {
      // Arrange
      const user = User.reconstitute({
        ...baseProps,
        firstName: undefined,
        lastName: undefined,
      });

      // Act & Assert
      expect(user.fullName).toBe('testuser');
    });

    it('should return username when both names are empty strings', () => {
      // Arrange
      const user = User.reconstitute({
        ...baseProps,
        firstName: '' as any,
        lastName: '' as any,
      });

      // Act & Assert
      expect(user.fullName).toBe('testuser');
    });
  });

  describe('isDeleted', () => {
    it('should return false when deletedAt is undefined', () => {
      // Arrange
      const user = User.reconstitute(baseProps);

      // Act & Assert
      expect(user.isDeleted()).toBe(false);
    });

    it('should return false when deletedAt is null', () => {
      // Arrange
      const user = User.reconstitute({
        ...baseProps,
        deletedAt: null as any,
      });

      // Act & Assert
      expect(user.isDeleted()).toBe(false);
    });

    it('should return true when deletedAt is set', () => {
      // Arrange
      const user = User.reconstitute({
        ...baseProps,
        deletedAt: new Date('2024-01-03'),
      });

      // Act & Assert
      expect(user.isDeleted()).toBe(true);
    });
  });
});
