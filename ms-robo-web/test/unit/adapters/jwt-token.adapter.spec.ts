import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtTokenAdapter } from '@infrastructure/external/jwt/jwt-token.adapter';
import {
  AccessTokenPayload,
  RefreshTokenPayload,
  JwtPermission,
} from '@core/application/identity/ports/token-service.port';
import { PermissionScope } from '@core/domain/authorization/value-objects/permission.vo';

describe('JwtTokenAdapter', () => {
  let adapter: JwtTokenAdapter;
  let jwtService: jest.Mocked<JwtService>;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    jwtService = {
      signAsync: jest.fn(),
    } as unknown as jest.Mocked<JwtService>;

    configService = {
      getOrThrow: jest.fn(),
    } as unknown as jest.Mocked<ConfigService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtTokenAdapter,
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    adapter = module.get<JwtTokenAdapter>(JwtTokenAdapter);
  });

  describe('signAccessToken', () => {
    it('should sign access token with correct payload', async () => {
      const payload: AccessTokenPayload = {
        id: 'user-123',
        role: 'user',
        roleId: 'role-1',
        sessionId: 'session-123',
        permissions: [{ code: 'users:read', scope: 'global' }],
      };
      const secret = 'access-secret';
      const expires = '15m';
      const mockToken = 'mock-access-token';

      configService.getOrThrow
        .mockReturnValueOnce(expires) // auth.expires
        .mockReturnValueOnce(secret); // auth.secret
      jwtService.signAsync.mockResolvedValue(mockToken);

      const result = await adapter.signAccessToken(payload);

      expect(jwtService.signAsync).toHaveBeenCalledWith(
        {
          id: payload.id,
          role: payload.role,
          roleId: payload.roleId,
          sessionId: payload.sessionId,
          permissions: payload.permissions,
        },
        { secret, expiresIn: expires },
      );
      expect(result.token).toBe(mockToken);
      expect(result.tokenExpires).toBeGreaterThan(Date.now());
    });

    it('should calculate correct token expiration time', async () => {
      const payload: AccessTokenPayload = {
        id: 'user-123',
        role: 'staff',
        roleId: 'role-1',
        sessionId: 'session-123',
        permissions: [],
      };
      const expires = '1h'; // 1 hour

      configService.getOrThrow
        .mockReturnValueOnce(expires)
        .mockReturnValueOnce('secret');
      jwtService.signAsync.mockResolvedValue('token');

      const beforeCall = Date.now();
      const result = await adapter.signAccessToken(payload);
      const afterCall = Date.now();

      // Token should expire in approximately 1 hour (3600000ms)
      const expectedMinExpiry = beforeCall + 3600000;
      const expectedMaxExpiry = afterCall + 3600000;

      expect(result.tokenExpires).toBeGreaterThanOrEqual(expectedMinExpiry);
      expect(result.tokenExpires).toBeLessThanOrEqual(expectedMaxExpiry);
    });

    it('should include permissions in token payload', async () => {
      const permissions: JwtPermission[] = [
        { code: 'users:read', scope: 'global' as PermissionScope },
        { code: 'accounts:write', scope: 'company' as PermissionScope },
      ];
      const payload: AccessTokenPayload = {
        id: 'user-123',
        role: 'user',
        roleId: 'role-1',
        sessionId: 'session-123',
        permissions,
      };

      configService.getOrThrow
        .mockReturnValueOnce('15m')
        .mockReturnValueOnce('secret');
      jwtService.signAsync.mockResolvedValue('token');

      await adapter.signAccessToken(payload);

      expect(jwtService.signAsync).toHaveBeenCalledWith(
        expect.objectContaining({ permissions }),
        expect.any(Object),
      );
    });
  });

  describe('signRefreshToken', () => {
    it('should sign refresh token with correct payload', async () => {
      const payload: RefreshTokenPayload = {
        sessionId: 'session-123',
        hash: 'refresh-hash',
      };
      const secret = 'refresh-secret';
      const expiresIn = '7d';
      const mockRefreshToken = 'mock-refresh-token';

      configService.getOrThrow
        .mockReturnValueOnce(secret) // auth.refreshSecret
        .mockReturnValueOnce(expiresIn); // auth.refreshExpires
      jwtService.signAsync.mockResolvedValue(mockRefreshToken);

      const result = await adapter.signRefreshToken(payload);

      expect(jwtService.signAsync).toHaveBeenCalledWith(
        {
          sessionId: payload.sessionId,
          hash: payload.hash,
        },
        { secret, expiresIn },
      );
      expect(result.refreshToken).toBe(mockRefreshToken);
    });

    it('should use refresh-specific config values', async () => {
      const payload: RefreshTokenPayload = {
        sessionId: 'session-123',
        hash: 'hash-value',
      };

      configService.getOrThrow
        .mockReturnValueOnce('refresh-secret-key')
        .mockReturnValueOnce('30d');
      jwtService.signAsync.mockResolvedValue('token');

      await adapter.signRefreshToken(payload);

      expect(configService.getOrThrow).toHaveBeenCalledWith(
        'auth.refreshSecret',
        {
          infer: true,
        },
      );
      expect(configService.getOrThrow).toHaveBeenCalledWith(
        'auth.refreshExpires',
        {
          infer: true,
        },
      );
    });
  });
});
