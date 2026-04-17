import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtRefreshStrategy } from '@infrastructure/external/passport/jwt-refresh.strategy';

describe('JwtRefreshStrategy', () => {
  let strategy: JwtRefreshStrategy;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(() => {
    configService = {
      getOrThrow: jest.fn().mockReturnValue('test-refresh-secret-key'),
    } as unknown as jest.Mocked<ConfigService>;

    strategy = new JwtRefreshStrategy(configService);
  });

  describe('constructor', () => {
    it('should retrieve auth refresh secret from config', () => {
      expect(configService.getOrThrow).toHaveBeenCalledWith(
        'auth.refreshSecret',
        {
          infer: true,
        },
      );
    });
  });

  describe('validate', () => {
    it('should return payload when sessionId is present', () => {
      // Arrange
      const payload = {
        sessionId: 123,
        hash: 'some-hash',
        iat: 1234567890,
        exp: 1234567890,
      };

      // Act
      const result = strategy.validate(payload);

      // Assert
      expect(result).toEqual(payload);
    });

    it('should throw UnauthorizedException when sessionId is missing', () => {
      // Arrange
      const payload = {
        hash: 'some-hash',
        iat: 1234567890,
        exp: 1234567890,
      } as any;

      // Act & Assert
      expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when sessionId is null', () => {
      // Arrange
      const payload = {
        sessionId: null,
        hash: 'some-hash',
        iat: 1234567890,
        exp: 1234567890,
      } as any;

      // Act & Assert
      expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when sessionId is empty string', () => {
      // Arrange
      const payload = {
        sessionId: '',
        hash: 'some-hash',
        iat: 1234567890,
        exp: 1234567890,
      } as any;

      // Act & Assert
      expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
    });
  });
});
