import { Username } from '@core/domain/identity/value-objects/username.vo';
import { InvalidUsernameError } from '@core/domain/identity/errors/identity.errors';

describe('Username Value Object', () => {
  describe('create', () => {
    it('should create valid username', () => {
      const username = Username.create('johndoe');

      expect(username.value).toBe('johndoe');
    });

    it('should normalize to lowercase', () => {
      const username = Username.create('JohnDoe');

      expect(username.value).toBe('johndoe');
    });

    it('should trim whitespace', () => {
      const username = Username.create('  johndoe  ');

      expect(username.value).toBe('johndoe');
    });

    it('should create username with exactly 3 characters', () => {
      const username = Username.create('abc');

      expect(username.value).toBe('abc');
    });

    it('should throw error for username shorter than 3 characters', () => {
      expect(() => Username.create('ab')).toThrow(InvalidUsernameError);
    });

    it('should throw error for single character', () => {
      expect(() => Username.create('a')).toThrow(InvalidUsernameError);
    });

    it('should throw error for empty string', () => {
      expect(() => Username.create('')).toThrow(InvalidUsernameError);
    });

    it('should throw error for null', () => {
      expect(() => Username.create(null as any)).toThrow(InvalidUsernameError);
    });

    it('should throw error for undefined', () => {
      expect(() => Username.create(undefined as any)).toThrow(
        InvalidUsernameError,
      );
    });

    it('should throw error for whitespace only', () => {
      expect(() => Username.create('   ')).toThrow(InvalidUsernameError);
    });

    it('should allow numbers in username', () => {
      const username = Username.create('user123');

      expect(username.value).toBe('user123');
    });

    it('should allow special characters', () => {
      const username = Username.create('user.name');

      expect(username.value).toBe('user.name');
    });
  });

  describe('equals', () => {
    it('should return true for equal usernames', () => {
      const username1 = Username.create('johndoe');
      const username2 = Username.create('johndoe');

      expect(username1.equals(username2)).toBe(true);
    });

    it('should return true for case-different input (normalized)', () => {
      const username1 = Username.create('JohnDoe');
      const username2 = Username.create('johndoe');

      expect(username1.equals(username2)).toBe(true);
    });

    it('should return false for different usernames', () => {
      const username1 = Username.create('johndoe');
      const username2 = Username.create('janedoe');

      expect(username1.equals(username2)).toBe(false);
    });
  });

  describe('toString', () => {
    it('should return username value', () => {
      const username = Username.create('johndoe');

      expect(username.toString()).toBe('johndoe');
    });
  });
});
