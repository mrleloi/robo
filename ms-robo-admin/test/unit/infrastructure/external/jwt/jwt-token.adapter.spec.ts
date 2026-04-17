import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtTokenAdapter } from '@infrastructure/external/jwt/jwt-token.adapter';
import {
  AccessTokenPayload,
  RefreshTokenPayload,
} from '@core/application/identity/ports/token-service.port';

describe('JwtTokenAdapter', () => {
  let adapter: JwtTokenAdapter;
  let jwtService: jest.Mocked<JwtService>;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(() => {
    jwtService = {
      signAsync: jest.fn(),
      verifyAsync: jest.fn(),
    } as unknown as jest.Mocked<JwtService>;

    configService = {
      getOrThrow: jest.fn(),
      get: jest.fn(),
    } as unknown as jest.Mocked<ConfigService>;

    adapter = new JwtTokenAdapter(jwtService, configService);
  });

  describe('signAccessToken', () => {
    const mockPayload: AccessTokenPayload = {
      id: 'USR-00000001',
      roleId: 'ROLE-001',
      sessionId: 'SESS-00000001',
      permissions: [
        { code: 'users:read', scope: 'global' },
        { code: 'accounts:write', scope: 'company' },
      ],
    };

    beforeEach(() => {
      configService.getOrThrow.mockImplementation((key: string) => {
        if (key === 'auth.expires') return '1h';
        if (key === 'auth.secret') return 'test-jwt-secret-key-123';
        throw new Error(`Unknown config key: ${key}`);
      });
    });

    it('should sign an access token with correct payload', async () => {
      // Arrange
      jwtService.signAsync.mockResolvedValue('mock-access-token');

      // Act
      const result = await adapter.signAccessToken(mockPayload);

      // Assert
      expect(jwtService.signAsync).toHaveBeenCalledWith(
        {
          id: 'USR-00000001',
          roleId: 'ROLE-001',
          sessionId: 'SESS-00000001',
          permissions: [
            { code: 'users:read', scope: 'global' },
            { code: 'accounts:write', scope: 'company' },
          ],
        },
        { secret: 'test-jwt-secret-key-123', expiresIn: '1h' },
      );
      expect(result.token).toBe('mock-access-token');
    });

    it('should return token expiration timestamp', async () => {
      // Arrange
      jwtService.signAsync.mockResolvedValue('mock-access-token');
      const beforeTime = Date.now();

      // Act
      const result = await adapter.signAccessToken(mockPayload);

      // Assert
      const afterTime = Date.now();
      // 1h = 3600000ms
      const expectedExpiresMin = beforeTime + 3600000;
      const expectedExpiresMax = afterTime + 3600000;

      expect(result.tokenExpires).toBeGreaterThanOrEqual(
        expectedExpiresMin - 100,
      );
      expect(result.tokenExpires).toBeLessThanOrEqual(expectedExpiresMax + 100);
    });

    it('should get config values using getOrThrow', async () => {
      // Arrange
      jwtService.signAsync.mockResolvedValue('mock-token');

      // Act
      await adapter.signAccessToken(mockPayload);

      // Assert
      expect(configService.getOrThrow).toHaveBeenCalledWith('auth.expires', {
        infer: true,
      });
      expect(configService.getOrThrow).toHaveBeenCalledWith('auth.secret', {
        infer: true,
      });
    });

    it('should handle payload without permissions', async () => {
      // Arrange
      const payloadWithoutPermissions: AccessTokenPayload = {
        id: 'USR-00000001',
        roleId: 'ROLE-001',
        sessionId: 'SESS-00000001',
      };
      jwtService.signAsync.mockResolvedValue('mock-token');

      // Act
      await adapter.signAccessToken(payloadWithoutPermissions);

      // Assert
      expect(jwtService.signAsync).toHaveBeenCalledWith(
        {
          id: 'USR-00000001',
          roleId: 'ROLE-001',
          sessionId: 'SESS-00000001',
          permissions: undefined,
        },
        expect.any(Object),
      );
    });

    it('should propagate JwtService errors', async () => {
      // Arrange
      jwtService.signAsync.mockRejectedValue(new Error('JWT signing failed'));

      // Act & Assert
      await expect(adapter.signAccessToken(mockPayload)).rejects.toThrow(
        'JWT signing failed',
      );
    });

    it('should handle different expiration formats', async () => {
      // Arrange
      configService.getOrThrow.mockImplementation((key: string) => {
        if (key === 'auth.expires') return '30m'; // 30 minutes
        if (key === 'auth.secret') return 'test-secret';
        throw new Error(`Unknown config key: ${key}`);
      });
      jwtService.signAsync.mockResolvedValue('mock-token');
      const beforeTime = Date.now();

      // Act
      const result = await adapter.signAccessToken(mockPayload);

      // Assert
      // 30m = 1800000ms
      expect(result.tokenExpires).toBeGreaterThanOrEqual(
        beforeTime + 1800000 - 100,
      );
    });
  });

  describe('signRefreshToken', () => {
    const mockPayload: RefreshTokenPayload = {
      sessionId: 'SESS-00000001',
      hash: 'session-hash-abc123',
    };

    beforeEach(() => {
      configService.getOrThrow.mockImplementation((key: string) => {
        if (key === 'auth.refreshSecret') return 'test-refresh-secret-key-456';
        if (key === 'auth.refreshExpires') return '7d';
        throw new Error(`Unknown config key: ${key}`);
      });
    });

    it('should sign a refresh token with correct payload', async () => {
      // Arrange
      jwtService.signAsync.mockResolvedValue('mock-refresh-token');

      // Act
      const result = await adapter.signRefreshToken(mockPayload);

      // Assert
      expect(jwtService.signAsync).toHaveBeenCalledWith(
        {
          sessionId: 'SESS-00000001',
          hash: 'session-hash-abc123',
        },
        { secret: 'test-refresh-secret-key-456', expiresIn: '7d' },
      );
      expect(result.refreshToken).toBe('mock-refresh-token');
    });

    it('should get refresh config values using getOrThrow', async () => {
      // Arrange
      jwtService.signAsync.mockResolvedValue('mock-refresh-token');

      // Act
      await adapter.signRefreshToken(mockPayload);

      // Assert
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

    it('should propagate JwtService errors for refresh tokens', async () => {
      // Arrange
      jwtService.signAsync.mockRejectedValue(
        new Error('Refresh token signing failed'),
      );

      // Act & Assert
      await expect(adapter.signRefreshToken(mockPayload)).rejects.toThrow(
        'Refresh token signing failed',
      );
    });
  });
});
