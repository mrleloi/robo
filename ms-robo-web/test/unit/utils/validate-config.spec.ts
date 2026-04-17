import 'reflect-metadata';
import { IsString, IsNumber, Min, IsOptional } from 'class-validator';
import validateConfig from '@shared/utils/validate-config';

class TestConfig {
  @IsString()
  name: string;

  @IsNumber()
  @Min(1)
  port: number;

  @IsOptional()
  @IsString()
  optional?: string;
}

describe('validateConfig', () => {
  describe('valid configuration', () => {
    it('should return validated config with all required fields', () => {
      const config = {
        name: 'test-app',
        port: 3000,
      };

      const result = validateConfig(config, TestConfig);

      expect(result).toBeInstanceOf(TestConfig);
      expect(result.name).toBe('test-app');
      expect(result.port).toBe(3000);
    });

    it('should return validated config with optional field', () => {
      const config = {
        name: 'test-app',
        port: 3000,
        optional: 'optional-value',
      };

      const result = validateConfig(config, TestConfig);

      expect(result.optional).toBe('optional-value');
    });

    it('should transform string port to number', () => {
      const config = {
        name: 'test-app',
        port: '8080',
      };

      const result = validateConfig(config, TestConfig);

      expect(result.port).toBe(8080);
      expect(typeof result.port).toBe('number');
    });
  });

  describe('invalid configuration', () => {
    it('should throw error for missing required field', () => {
      const config = {
        port: 3000,
      };

      expect(() => validateConfig(config, TestConfig)).toThrow();
    });

    it('should throw error for invalid port type that cannot be converted', () => {
      const config = {
        name: 'test-app',
        port: 'not-a-number',
      };

      expect(() => validateConfig(config, TestConfig)).toThrow();
    });

    it('should throw error for constraint violation', () => {
      const config = {
        name: 'test-app',
        port: 0, // Min is 1
      };

      expect(() => validateConfig(config, TestConfig)).toThrow();
    });

    it('should throw error for negative port', () => {
      const config = {
        name: 'test-app',
        port: -1,
      };

      expect(() => validateConfig(config, TestConfig)).toThrow();
    });
  });
});
