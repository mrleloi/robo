import {
  UserRegistrationService,
  UserNameInfo,
} from '@core/domain/identity/services/user-registration.service';
import type { UserType } from '@persistence/entities/authorization/role.entity';

describe('UserRegistrationService', () => {
  describe('isAgentUserType', () => {
    it('should return true for agent userType', () => {
      expect(UserRegistrationService.isAgentUserType('agent' as UserType)).toBe(
        true,
      );
    });

    it('should return false for client userType', () => {
      expect(
        UserRegistrationService.isAgentUserType('client' as UserType),
      ).toBe(false);
    });

    it('should return false for admin userType', () => {
      expect(UserRegistrationService.isAgentUserType('admin' as UserType)).toBe(
        false,
      );
    });
  });

  describe('isClientUserType', () => {
    it('should return true for client userType', () => {
      expect(
        UserRegistrationService.isClientUserType('client' as UserType),
      ).toBe(true);
    });

    it('should return false for agent userType', () => {
      expect(
        UserRegistrationService.isClientUserType('agent' as UserType),
      ).toBe(false);
    });

    it('should return false for admin userType', () => {
      expect(
        UserRegistrationService.isClientUserType('admin' as UserType),
      ).toBe(false);
    });
  });

  describe('isAdminUserType', () => {
    it('should return true for admin userType', () => {
      expect(UserRegistrationService.isAdminUserType('admin' as UserType)).toBe(
        true,
      );
    });

    it('should return false for agent userType', () => {
      expect(UserRegistrationService.isAdminUserType('agent' as UserType)).toBe(
        false,
      );
    });

    it('should return false for client userType', () => {
      expect(
        UserRegistrationService.isAdminUserType('client' as UserType),
      ).toBe(false);
    });
  });

  describe('generateEntityNames', () => {
    it('should generate names from first and last name', () => {
      const user: UserNameInfo = {
        firstName: 'John',
        lastName: 'Doe',
        username: 'johndoe',
      };

      const result = UserRegistrationService.generateEntityNames(user);

      expect(result.agentName).toBe('John Doe');
      expect(result.clientName).toBe('John Doe');
      expect(result.accountName).toBe('John Doe - Primary Account');
    });

    it('should use first name only when last name is not provided', () => {
      const user: UserNameInfo = {
        firstName: 'John',
        lastName: null,
        username: 'johndoe',
      };

      const result = UserRegistrationService.generateEntityNames(user);

      expect(result.agentName).toBe('John');
      expect(result.clientName).toBe('John');
      expect(result.accountName).toBe('John - Primary Account');
    });

    it('should use last name only when first name is not provided', () => {
      const user: UserNameInfo = {
        firstName: null,
        lastName: 'Doe',
        username: 'johndoe',
      };

      const result = UserRegistrationService.generateEntityNames(user);

      expect(result.agentName).toBe('Doe');
      expect(result.clientName).toBe('Doe');
      expect(result.accountName).toBe('Doe - Primary Account');
    });

    it('should fall back to username when no names provided', () => {
      const user: UserNameInfo = {
        firstName: null,
        lastName: null,
        username: 'johndoe',
      };

      const result = UserRegistrationService.generateEntityNames(user);

      expect(result.agentName).toBe('johndoe');
      expect(result.clientName).toBe('johndoe');
      expect(result.accountName).toBe('johndoe - Primary Account');
    });

    it('should fall back to username when names are empty strings', () => {
      const user: UserNameInfo = {
        firstName: '',
        lastName: '',
        username: 'johndoe',
      };

      const result = UserRegistrationService.generateEntityNames(user);

      expect(result.agentName).toBe('johndoe');
      expect(result.clientName).toBe('johndoe');
      expect(result.accountName).toBe('johndoe - Primary Account');
    });
  });

  describe('getFullName', () => {
    it('should return full name from first and last name', () => {
      const user: UserNameInfo = {
        firstName: 'John',
        lastName: 'Doe',
        username: 'johndoe',
      };

      expect(UserRegistrationService.getFullName(user)).toBe('John Doe');
    });

    it('should return first name only when last name missing', () => {
      const user: UserNameInfo = {
        firstName: 'John',
        lastName: null,
        username: 'johndoe',
      };

      expect(UserRegistrationService.getFullName(user)).toBe('John');
    });

    it('should return last name only when first name missing', () => {
      const user: UserNameInfo = {
        firstName: null,
        lastName: 'Doe',
        username: 'johndoe',
      };

      expect(UserRegistrationService.getFullName(user)).toBe('Doe');
    });

    it('should return username when no names provided', () => {
      const user: UserNameInfo = {
        firstName: null,
        lastName: null,
        username: 'johndoe',
      };

      expect(UserRegistrationService.getFullName(user)).toBe('johndoe');
    });

    it('should trim whitespace between names', () => {
      const user: UserNameInfo = {
        firstName: 'John',
        lastName: 'Doe',
        username: 'johndoe',
      };

      const result = UserRegistrationService.getFullName(user);
      expect(result).toBe('John Doe');
      expect(result).not.toContain('  '); // No double spaces
    });
  });
});
