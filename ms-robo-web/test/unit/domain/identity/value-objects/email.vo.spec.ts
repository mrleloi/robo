import { Email } from '@core/domain/identity/value-objects/email.vo';
import { InvalidEmailFormatError } from '@core/domain/identity/errors/identity.errors';

describe('Email Value Object', () => {
  describe('create', () => {
    it('should create valid email', () => {
      const email = Email.create('test@example.com');

      expect(email.value).toBe('test@example.com');
    });

    it('should normalize email to lowercase', () => {
      const email = Email.create('Test@EXAMPLE.COM');

      expect(email.value).toBe('test@example.com');
    });

    it('should trim whitespace', () => {
      const email = Email.create('  test@example.com  ');

      expect(email.value).toBe('test@example.com');
    });

    it('should accept email with plus sign', () => {
      const email = Email.create('test+filter@example.com');

      expect(email.value).toBe('test+filter@example.com');
    });

    it('should accept email with dots', () => {
      const email = Email.create('first.last@example.com');

      expect(email.value).toBe('first.last@example.com');
    });

    it('should accept email with subdomain', () => {
      const email = Email.create('test@mail.example.com');

      expect(email.value).toBe('test@mail.example.com');
    });

    it('should throw error for invalid email without @', () => {
      expect(() => Email.create('testexample.com')).toThrow(
        InvalidEmailFormatError,
      );
    });

    it('should throw error for invalid email without domain', () => {
      expect(() => Email.create('test@')).toThrow(InvalidEmailFormatError);
    });

    it('should throw error for empty string', () => {
      expect(() => Email.create('')).toThrow(InvalidEmailFormatError);
    });

    it('should throw error for null', () => {
      expect(() => Email.create(null as any)).toThrow(InvalidEmailFormatError);
    });

    it('should throw error for undefined', () => {
      expect(() => Email.create(undefined as any)).toThrow(
        InvalidEmailFormatError,
      );
    });

    it('should throw error for whitespace only', () => {
      expect(() => Email.create('   ')).toThrow(InvalidEmailFormatError);
    });

    it('should throw error for email with spaces', () => {
      expect(() => Email.create('test @example.com')).toThrow(
        InvalidEmailFormatError,
      );
    });
  });
});
