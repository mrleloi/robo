import { Password } from '@core/domain/identity/value-objects/password.vo';
import { WeakPasswordError } from '@core/domain/identity/errors/identity.errors';

describe('Password Value Object', () => {
  describe('create', () => {
    it('should create password with minimum 6 characters', () => {
      const password = Password.create('123456');

      expect(password.value).toBe('123456');
    });

    it('should create password with more than minimum characters', () => {
      const password = Password.create('strongpassword123');

      expect(password.value).toBe('strongpassword123');
    });

    it('should throw error for password shorter than minimum', () => {
      expect(() => Password.create('12345')).toThrow(WeakPasswordError);
    });

    it('should throw error for empty password', () => {
      expect(() => Password.create('')).toThrow(WeakPasswordError);
    });

    it('should throw error for null', () => {
      expect(() => Password.create(null as any)).toThrow(WeakPasswordError);
    });

    it('should throw error for undefined', () => {
      expect(() => Password.create(undefined as any)).toThrow(
        WeakPasswordError,
      );
    });

    it('should consider trimmed length', () => {
      // '   123' has only 3 non-whitespace chars when trimmed
      expect(() => Password.create('   123')).toThrow(WeakPasswordError);
    });

    it('should allow custom minimum length', () => {
      const password = Password.create('12345678', 8);

      expect(password.value).toBe('12345678');
    });

    it('should throw for below custom minimum length', () => {
      expect(() => Password.create('1234567', 8)).toThrow(WeakPasswordError);
    });

    it('should preserve password with special characters', () => {
      const password = Password.create('P@ssw0rd!');

      expect(password.value).toBe('P@ssw0rd!');
    });
  });

  describe('equals', () => {
    it('should return true for equal passwords', () => {
      const password1 = Password.create('password123');
      const password2 = Password.create('password123');

      expect(password1.equals(password2)).toBe(true);
    });

    it('should return false for different passwords', () => {
      const password1 = Password.create('password123');
      const password2 = Password.create('different456');

      expect(password1.equals(password2)).toBe(false);
    });

    it('should be case sensitive', () => {
      const password1 = Password.create('Password');
      const password2 = Password.create('password');

      expect(password1.equals(password2)).toBe(false);
    });
  });
});
