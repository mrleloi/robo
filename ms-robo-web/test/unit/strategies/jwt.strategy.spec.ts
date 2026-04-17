import { JwtStrategy } from '@infrastructure/external/passport/jwt.strategy';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PermissionScope } from '@core/domain/authorization/value-objects/permission.vo';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  let mockConfigService: jest.Mocked<ConfigService>;

  beforeEach(() => {
    mockConfigService = {
      getOrThrow: jest.fn().mockReturnValue('test-secret-key-12345'),
    } as any;

    strategy = new JwtStrategy(mockConfigService);
  });

  describe('constructor', () => {
    it('should initialize with secret from config', () => {
      expect(mockConfigService.getOrThrow).toHaveBeenCalledWith('auth.secret', {
        infer: true,
      });
    });
  });

  describe('validate', () => {
    it('should return payload when valid', () => {
      const payload = {
        id: 'user-123',
        role: 'user',
        roleId: 'role-client',
        sessionId: 'session-123',
        permissions: [],
        iat: 1704067200,
        exp: 1704153600,
      };

      const result = strategy.validate(payload);

      expect(result).toEqual(payload);
    });

    it('should throw UnauthorizedException when id is missing', () => {
      const payload = {
        roleId: 'role-client',
        sessionId: 'session-123',
      } as any;

      expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when id is null', () => {
      const payload = {
        id: null,
        roleId: 'role-client',
        sessionId: 'session-123',
      } as any;

      expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when id is undefined', () => {
      const payload = {
        id: undefined,
        roleId: 'role-client',
        sessionId: 'session-123',
      } as any;

      expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when id is empty string', () => {
      const payload = {
        id: '',
        roleId: 'role-client',
        sessionId: 'session-123',
      } as any;

      expect(() => strategy.validate(payload)).toThrow(UnauthorizedException);
    });

    it('should preserve all payload properties', () => {
      const scope: PermissionScope = 'global';
      const payload = {
        id: 'user-123',
        role: 'system-administrator',
        roleId: 'role-admin',
        sessionId: 'session-456',
        permissions: [{ code: 'users:read', scope }],
        iat: 1704067200,
        exp: 1704153600,
      };

      const result = strategy.validate(payload);

      expect(result.role).toBe('system-administrator');
      expect(result.roleId).toBe('role-admin');
      expect(result.sessionId).toBe('session-456');
      expect(result.permissions).toHaveLength(1);
      expect(result.iat).toBe(1704067200);
      expect(result.exp).toBe(1704153600);
    });
  });
});
