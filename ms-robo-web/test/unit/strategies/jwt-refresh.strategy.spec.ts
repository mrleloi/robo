import { JwtRefreshStrategy } from '@infrastructure/external/passport/jwt-refresh.strategy';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

describe('JwtRefreshStrategy', () => {
  let strategy: JwtRefreshStrategy;
  let mockConfigService: jest.Mocked<ConfigService>;

  beforeEach(() => {
    mockConfigService = {
      getOrThrow: jest.fn().mockReturnValue('test-refresh-secret-12345'),
    } as any;

    strategy = new JwtRefreshStrategy(mockConfigService);
  });

  describe('constructor', () => {
    it('should initialize with refresh secret from config', () => {
      expect(mockConfigService.getOrThrow).toHaveBeenCalledWith(
        'auth.refreshSecret',
        { infer: true },
      );
    });
  });

  describe('validate', () => {
    it('should return payload when valid', () => {
      const payload = {
        sessionId: 123,
        hash: 'abc123hash',
        iat: 1704067200,
        exp: 1704153600,
      };

      const result = strategy.validate(payload);

      expect(result).toEqual(payload);
    });

    it('should throw UnauthorizedException when sessionId is missing', () => {
      const payload = {
        hash: 'abc123hash',
      } as any;

      expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when sessionId is null', () => {
      const payload = {
        sessionId: null,
        hash: 'abc123hash',
      } as any;

      expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when sessionId is undefined', () => {
      const payload = {
        sessionId: undefined,
        hash: 'abc123hash',
      } as any;

      expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when sessionId is empty string', () => {
      const payload = {
        sessionId: '',
        hash: 'abc123hash',
      } as any;

      expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
    });

    it('should preserve all payload properties', () => {
      const payload = {
        sessionId: 456,
        hash: 'xyz789hash',
        iat: 1704067200,
        exp: 1704153600,
      };

      const result = strategy.validate(payload);

      expect(result.sessionId).toBe(456);
      expect(result.hash).toBe('xyz789hash');
      expect(result.iat).toBe(1704067200);
      expect(result.exp).toBe(1704153600);
    });
  });
});
