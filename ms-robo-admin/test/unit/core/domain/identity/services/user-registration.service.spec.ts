import {
  UserRegistrationService,
  UserNameInfo,
} from '@core/domain/identity/services/user-registration.service';

describe('UserRegistrationService', () => {
  describe('isAgentUserType', () => {
    it('should return true for agent user type', () => {
      expect(UserRegistrationService.isAgentUserType('agent')).toBe(true);
    });

    it('should return false for client user type', () => {
      expect(UserRegistrationService.isAgentUserType('client')).toBe(false);
    });

    it('should return false for admin user type', () => {
      expect(UserRegistrationService.isAgentUserType('admin')).toBe(false);
    });
  });

  describe('isClientUserType', () => {
    it('should return true for client user type', () => {
      expect(UserRegistrationService.isClientUserType('client')).toBe(true);
    });

    it('should return false for agent user type', () => {
      expect(UserRegistrationService.isClientUserType('agent')).toBe(false);
    });

    it('should return false for admin user type', () => {
      expect(UserRegistrationService.isClientUserType('admin')).toBe(false);
    });
  });

  describe('isAdminUserType', () => {
    it('should return true for admin user type', () => {
      expect(UserRegistrationService.isAdminUserType('admin')).toBe(true);
    });

    it('should return false for agent user type', () => {
      expect(UserRegistrationService.isAdminUserType('agent')).toBe(false);
    });

    it('should return false for client user type', () => {
      expect(UserRegistrationService.isAdminUserType('client')).toBe(false);
    });
  });

  describe('generateEntityNames', () => {
    it('should generate names from full name (first and last)', () => {
      // Arrange
      const user: UserNameInfo = {
        firstName: 'John',
        lastName: 'Doe',
        username: 'johndoe',
      };

      // Act
      const result = UserRegistrationService.generateEntityNames(user);

      // Assert
      expect(result).toEqual({
        agentName: 'John Doe',
        clientName: 'John Doe',
        accountName: 'John Doe - Primary Account',
      });
    });

    it('should generate names from first name only', () => {
      // Arrange
      const user: UserNameInfo = {
        firstName: 'John',
        lastName: null,
        username: 'johndoe',
      };

      // Act
      const result = UserRegistrationService.generateEntityNames(user);

      // Assert
      expect(result).toEqual({
        agentName: 'John',
        clientName: 'John',
        accountName: 'John - Primary Account',
      });
    });

    it('should generate names from last name only', () => {
      // Arrange
      const user: UserNameInfo = {
        firstName: null,
        lastName: 'Doe',
        username: 'johndoe',
      };

      // Act
      const result = UserRegistrationService.generateEntityNames(user);

      // Assert
      expect(result).toEqual({
        agentName: 'Doe',
        clientName: 'Doe',
        accountName: 'Doe - Primary Account',
      });
    });

    it('should fall back to username when no name provided', () => {
      // Arrange
      const user: UserNameInfo = {
        firstName: null,
        lastName: null,
        username: 'johndoe',
      };

      // Act
      const result = UserRegistrationService.generateEntityNames(user);

      // Assert
      expect(result).toEqual({
        agentName: 'johndoe',
        clientName: 'johndoe',
        accountName: 'johndoe - Primary Account',
      });
    });

    it('should fall back to username when names are empty strings', () => {
      // Arrange
      const user: UserNameInfo = {
        firstName: '',
        lastName: '',
        username: 'johndoe',
      };

      // Act
      const result = UserRegistrationService.generateEntityNames(user);

      // Assert
      expect(result).toEqual({
        agentName: 'johndoe',
        clientName: 'johndoe',
        accountName: 'johndoe - Primary Account',
      });
    });

    it('should handle undefined first/last names', () => {
      // Arrange
      const user: UserNameInfo = {
        username: 'johndoe',
      };

      // Act
      const result = UserRegistrationService.generateEntityNames(user);

      // Assert
      expect(result).toEqual({
        agentName: 'johndoe',
        clientName: 'johndoe',
        accountName: 'johndoe - Primary Account',
      });
    });
  });

  describe('getFullName', () => {
    it('should return full name when first and last provided', () => {
      // Arrange
      const user: UserNameInfo = {
        firstName: 'John',
        lastName: 'Doe',
        username: 'johndoe',
      };

      // Act
      const result = UserRegistrationService.getFullName(user);

      // Assert
      expect(result).toBe('John Doe');
    });

    it('should return first name only when last name is null', () => {
      // Arrange
      const user: UserNameInfo = {
        firstName: 'John',
        lastName: null,
        username: 'johndoe',
      };

      // Act
      const result = UserRegistrationService.getFullName(user);

      // Assert
      expect(result).toBe('John');
    });

    it('should return last name only when first name is null', () => {
      // Arrange
      const user: UserNameInfo = {
        firstName: null,
        lastName: 'Doe',
        username: 'johndoe',
      };

      // Act
      const result = UserRegistrationService.getFullName(user);

      // Assert
      expect(result).toBe('Doe');
    });

    it('should return username when no names provided', () => {
      // Arrange
      const user: UserNameInfo = {
        firstName: null,
        lastName: null,
        username: 'johndoe',
      };

      // Act
      const result = UserRegistrationService.getFullName(user);

      // Assert
      expect(result).toBe('johndoe');
    });

    it('should return username when names are empty strings', () => {
      // Arrange
      const user: UserNameInfo = {
        firstName: '',
        lastName: '',
        username: 'johndoe',
      };

      // Act
      const result = UserRegistrationService.getFullName(user);

      // Assert
      expect(result).toBe('johndoe');
    });
  });
});
