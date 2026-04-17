import { BcryptPasswordHasherAdapter } from '@infrastructure/external/bcrypt/bcrypt-password-hasher.adapter';

describe('BcryptPasswordHasherAdapter', () => {
  let adapter: BcryptPasswordHasherAdapter;

  beforeEach(() => {
    adapter = new BcryptPasswordHasherAdapter();
  });

  describe('hash', () => {
    it('should hash a password', async () => {
      const plain = 'password123';

      const hashed = await adapter.hash(plain);

      expect(hashed).toBeDefined();
      expect(hashed).not.toBe(plain);
      expect(hashed.length).toBeGreaterThan(plain.length);
    });

    it('should produce different hashes for same password', async () => {
      const plain = 'password123';

      const hash1 = await adapter.hash(plain);
      const hash2 = await adapter.hash(plain);

      expect(hash1).not.toBe(hash2);
    });

    it('should produce different hashes for different passwords', async () => {
      const password1 = 'password123';
      const password2 = 'password456';

      const hash1 = await adapter.hash(password1);
      const hash2 = await adapter.hash(password2);

      expect(hash1).not.toBe(hash2);
    });

    it('should handle empty string', async () => {
      const plain = '';

      const hashed = await adapter.hash(plain);

      expect(hashed).toBeDefined();
      expect(hashed.length).toBeGreaterThan(0);
    });

    it('should handle special characters', async () => {
      const plain = '!@#$%^&*()_+-=[]{}|;:\'",.<>?/`~';

      const hashed = await adapter.hash(plain);

      expect(hashed).toBeDefined();
    });

    it('should handle unicode characters', async () => {
      const plain = 'пароль123日本語';

      const hashed = await adapter.hash(plain);

      expect(hashed).toBeDefined();
    });
  });

  describe('compare', () => {
    it('should return true for correct password', async () => {
      const plain = 'password123';
      const hashed = await adapter.hash(plain);

      const result = await adapter.compare(plain, hashed);

      expect(result).toBe(true);
    });

    it('should return false for incorrect password', async () => {
      const plain = 'password123';
      const hashed = await adapter.hash(plain);

      const result = await adapter.compare('wrongpassword', hashed);

      expect(result).toBe(false);
    });

    it('should return false for similar but different password', async () => {
      const plain = 'password123';
      const hashed = await adapter.hash(plain);

      const result = await adapter.compare('Password123', hashed);

      expect(result).toBe(false);
    });

    it('should return false for empty password against hash', async () => {
      const plain = 'password123';
      const hashed = await adapter.hash(plain);

      const result = await adapter.compare('', hashed);

      expect(result).toBe(false);
    });

    it('should return false for invalid hash format', async () => {
      const plain = 'password123';
      const invalidHash = 'not-a-valid-bcrypt-hash';

      const result = await adapter.compare(plain, invalidHash);

      expect(result).toBe(false);
    });
  });
});
