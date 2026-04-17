import 'reflect-metadata';
import { IsString, IsNumber, IsOptional, Min } from 'class-validator';
import validateConfig from '@shared/utils/validate-config';

class TestConfig {
  @IsString()
  name: string;

  @IsNumber()
  @Min(0)
  port: number;

  @IsOptional()
  @IsString()
  optional?: string;
}

describe('validateConfig', () => {
  it('should return validated config when all values are valid', () => {
    // Arrange
    const config = {
      name: 'test-app',
      port: 3000,
    };

    // Act
    const result = validateConfig(config, TestConfig);

    // Assert
    expect(result).toBeInstanceOf(TestConfig);
    expect(result.name).toBe('test-app');
    expect(result.port).toBe(3000);
  });

  it('should handle optional properties', () => {
    // Arrange
    const config = {
      name: 'test-app',
      port: 3000,
      optional: 'value',
    };

    // Act
    const result = validateConfig(config, TestConfig);

    // Assert
    expect(result.optional).toBe('value');
  });

  it('should throw error when required property is missing', () => {
    // Arrange
    const config = {
      name: 'test-app',
      // port is missing
    };

    // Act & Assert
    expect(() => validateConfig(config, TestConfig)).toThrow();
  });

  it('should throw error when property type is invalid', () => {
    // Arrange
    const config = {
      name: 'test-app',
      port: 'not-a-number', // should be number
    };

    // Act & Assert
    expect(() => validateConfig(config, TestConfig)).toThrow();
  });

  it('should throw error when validation rule fails', () => {
    // Arrange
    const config = {
      name: 'test-app',
      port: -1, // Min(0) validation fails
    };

    // Act & Assert
    expect(() => validateConfig(config, TestConfig)).toThrow();
  });

  it('should enable implicit conversion', () => {
    // Arrange
    const config = {
      name: 'test-app',
      port: '3000', // string that should be converted to number
    };

    // Act
    const result = validateConfig(config, TestConfig);

    // Assert
    expect(result.port).toBe(3000);
    expect(typeof result.port).toBe('number');
  });
});
