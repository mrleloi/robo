import { BcryptPasswordHasherAdapter } from '@infrastructure/external/bcrypt/bcrypt-password-hasher.adapter';

describe('BcryptPasswordHasherAdapter', () => {
  let adapter: BcryptPasswordHasherAdapter;

  beforeEach(() => {
    adapter = new BcryptPasswordHasherAdapter();
  });

  describe('hash', () => {
    it('should hash a password', async () => {
      // Arrange
      const plainPassword = 'MySecurePassword123!';

      // Act
      const hashedPassword = await adapter.hash(plainPassword);

      // Assert
      expect(hashedPassword).toBeDefined();
      expect(hashedPassword).not.toBe(plainPassword);
      expect(hashedPassword.length).toBeGreaterThan(0);
    });

    it('should generate different hashes for the same password', async () => {
      // Arrange
      const plainPassword = 'MySecurePassword123!';

      // Act
      const hash1 = await adapter.hash(plainPassword);
      const hash2 = await adapter.hash(plainPassword);

      // Assert - bcrypt with random salt produces different hashes
      expect(hash1).not.toBe(hash2);
    }, 15000);

    it('should produce bcrypt-formatted hash', async () => {
      // Arrange
      const plainPassword = 'TestPassword';

      // Act
      const hashedPassword = await adapter.hash(plainPassword);

      // Assert - bcrypt hashes start with $2a$, $2b$, or $2y$
      expect(hashedPassword).toMatch(/^\$2[aby]\$\d+\$/);
    });

    it('should use salt rounds of 10', async () => {
      // Arrange
      const plainPassword = 'TestPassword';

      // Act
      const hashedPassword = await adapter.hash(plainPassword);

      // Assert - hash format includes cost factor (10)
      expect(hashedPassword).toMatch(/^\$2[aby]\$10\$/);
    });

    it('should handle empty string', async () => {
      // Arrange
      const plainPassword = '';

      // Act
      const hashedPassword = await adapter.hash(plainPassword);

      // Assert
      expect(hashedPassword).toBeDefined();
      expect(hashedPassword.length).toBeGreaterThan(0);
    });

    it('should handle special characters', async () => {
      // Arrange
      const plainPassword = '!@#$%^&*()_+-=[]{}|;:",.<>?/~`';

      // Act
      const hashedPassword = await adapter.hash(plainPassword);

      // Assert
      expect(hashedPassword).toBeDefined();
      expect(hashedPassword).toMatch(/^\$2[aby]\$10\$/);
    });

    it('should handle unicode characters', async () => {
      // Arrange
      const plainPassword = 'пароль密码パスワード';

      // Act
      const hashedPassword = await adapter.hash(plainPassword);

      // Assert
      expect(hashedPassword).toBeDefined();
      expect(hashedPassword).toMatch(/^\$2[aby]\$10\$/);
    });

    it('should handle very long passwords', async () => {
      // Arrange - bcrypt truncates at 72 bytes
      const plainPassword = 'a'.repeat(100);

      // Act
      const hashedPassword = await adapter.hash(plainPassword);

      // Assert
      expect(hashedPassword).toBeDefined();
      expect(hashedPassword).toMatch(/^\$2[aby]\$10\$/);
    });
  });

  describe('compare', () => {
    it('should return true for matching password', async () => {
      // Arrange
      const plainPassword = 'MySecurePassword123!';
      const hashedPassword = await adapter.hash(plainPassword);

      // Act
      const result = await adapter.compare(plainPassword, hashedPassword);

      // Assert
      expect(result).toBe(true);
    });

    it('should return false for non-matching password', async () => {
      // Arrange
      const plainPassword = 'MySecurePassword123!';
      const wrongPassword = 'WrongPassword456!';
      const hashedPassword = await adapter.hash(plainPassword);

      // Act
      const result = await adapter.compare(wrongPassword, hashedPassword);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false for similar but different password', async () => {
      // Arrange
      const plainPassword = 'MySecurePassword123!';
      const similarPassword = 'MySecurePassword123'; // missing !
      const hashedPassword = await adapter.hash(plainPassword);

      // Act
      const result = await adapter.compare(similarPassword, hashedPassword);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false for case-sensitive mismatch', async () => {
      // Arrange
      const plainPassword = 'MySecurePassword';
      const wrongCasePassword = 'mysecurepassword';
      const hashedPassword = await adapter.hash(plainPassword);

      // Act
      const result = await adapter.compare(wrongCasePassword, hashedPassword);

      // Assert
      expect(result).toBe(false);
    });

    it('should handle comparison with empty password', async () => {
      // Arrange
      const plainPassword = 'SomePassword';
      const hashedPassword = await adapter.hash(plainPassword);

      // Act
      const result = await adapter.compare('', hashedPassword);

      // Assert
      expect(result).toBe(false);
    });

    it('should verify empty password hash correctly', async () => {
      // Arrange
      const plainPassword = '';
      const hashedPassword = await adapter.hash(plainPassword);

      // Act
      const result = await adapter.compare('', hashedPassword);

      // Assert
      expect(result).toBe(true);
    });

    it('should handle special characters correctly', async () => {
      // Arrange
      const plainPassword = '!@#$%^&*()_+-=[]{}|;:",.<>?/~`';
      const hashedPassword = await adapter.hash(plainPassword);

      // Act
      const result = await adapter.compare(plainPassword, hashedPassword);

      // Assert
      expect(result).toBe(true);
    });

    it('should handle unicode characters correctly', async () => {
      // Arrange
      const plainPassword = 'пароль密码パスワード';
      const hashedPassword = await adapter.hash(plainPassword);

      // Act
      const result = await adapter.compare(plainPassword, hashedPassword);

      // Assert
      expect(result).toBe(true);
    });

    it('should return false for invalid hash format', async () => {
      // Arrange
      const plainPassword = 'TestPassword';
      const invalidHash = 'not-a-valid-bcrypt-hash';

      // Act
      const result = await adapter.compare(plainPassword, invalidHash);

      // Assert
      expect(result).toBe(false);
    });
  });
});
