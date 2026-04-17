import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from '@infrastructure/external/passport/jwt.strategy';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(() => {
    configService = {
      getOrThrow: jest.fn().mockReturnValue('test-secret-key'),
    } as unknown as jest.Mocked<ConfigService>;

    strategy = new JwtStrategy(configService);
  });

  describe('constructor', () => {
    it('should retrieve auth secret from config', () => {
      expect(configService.getOrThrow).toHaveBeenCalledWith('auth.secret', {
        infer: true,
      });
    });
  });

  describe('validate', () => {
    it('should return payload when id is present', () => {
      // Arrange
      const payload = {
        id: 'user-123',
        username: 'testuser',
        roleId: 'ROLE001',
        sessionId: 'session-123',
        iat: 1234567890,
        exp: 1234567890,
      };

      // Act
      const result = strategy.validate(payload);

      // Assert
      expect(result).toEqual(payload);
    });

    it('should throw UnauthorizedException when id is missing', () => {
      // Arrange
      const payload = {
        username: 'testuser',
        roleId: 'ROLE001',
        sessionId: 'session-123',
        iat: 1234567890,
        exp: 1234567890,
      } as any;

      // Act & Assert
      expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when id is null', () => {
      // Arrange
      const payload = {
        id: null,
        username: 'testuser',
        roleId: 'ROLE001',
        sessionId: 'session-123',
        iat: 1234567890,
        exp: 1234567890,
      } as any;

      // Act & Assert
      expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when id is empty string', () => {
      // Arrange
      const payload = {
        id: '',
        username: 'testuser',
        roleId: 'ROLE001',
        sessionId: 'session-123',
        iat: 1234567890,
        exp: 1234567890,
      } as any;

      // Act & Assert
      expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
    });
  });
});
