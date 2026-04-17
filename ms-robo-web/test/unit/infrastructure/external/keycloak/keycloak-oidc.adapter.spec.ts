import { BadGatewayException, UnauthorizedException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of, throwError } from 'rxjs';
import { AxiosError, AxiosHeaders, AxiosResponse } from 'axios';
import { KeycloakOidcAdapter } from '@infrastructure/external/keycloak/keycloak-oidc.adapter';

describe('KeycloakOidcAdapter', () => {
  let adapter: KeycloakOidcAdapter;
  let mockHttpService: jest.Mocked<HttpService>;
  let mockConfigService: jest.Mocked<ConfigService>;

  const keycloakConfig = {
    baseUrl: 'https://keycloak.example.com',
    realm: 'test-realm',
    clientId: 'test-client',
    clientSecret: 'test-secret',
    redirectUri: 'https://app.example.com/callback',
  };

  beforeEach(() => {
    mockHttpService = {
      post: jest.fn(),
    } as any;

    mockConfigService = {
      get: jest.fn().mockReturnValue(keycloakConfig),
    } as any;

    adapter = new KeycloakOidcAdapter(mockHttpService, mockConfigService);
  });

  describe('exchangeCode', () => {
    const code = 'auth-code-123';
    const codeVerifier = 'verifier-456';
    const redirectUri = 'https://app.example.com/callback';

    it('should exchange code for tokens successfully', async () => {
      const tokenResponse: AxiosResponse = {
        data: {
          access_token: 'access-token-value',
          id_token: 'id-token-value',
          refresh_token: 'refresh-token-value',
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: { headers: new AxiosHeaders() },
      };

      mockHttpService.post.mockReturnValue(of(tokenResponse));

      const result = await adapter.exchangeCode(
        code,
        codeVerifier,
        redirectUri,
      );

      expect(result).toEqual({
        accessToken: 'access-token-value',
        idToken: 'id-token-value',
        refreshToken: 'refresh-token-value',
      });

      expect(mockHttpService.post).toHaveBeenCalledWith(
        'https://keycloak.example.com/realms/test-realm/protocol/openid-connect/token',
        expect.any(String),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
      );

      const body = mockHttpService.post.mock.calls[0][1] as string;
      const params = new URLSearchParams(body);
      expect(params.get('grant_type')).toBe('authorization_code');
      expect(params.get('code')).toBe(code);
      expect(params.get('client_id')).toBe('test-client');
      expect(params.get('client_secret')).toBe('test-secret');
      expect(params.get('redirect_uri')).toBe(redirectUri);
      expect(params.get('code_verifier')).toBe(codeVerifier);
    });

    it('should throw UnauthorizedException on 400 response', async () => {
      const axiosError = new AxiosError(
        'Bad Request',
        '400',
        undefined,
        undefined,
        { status: 400, data: { error: 'invalid_grant' } } as any,
      );

      mockHttpService.post.mockReturnValue(throwError(() => axiosError));

      await expect(
        adapter.exchangeCode(code, codeVerifier, redirectUri),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException on 401 response', async () => {
      const axiosError = new AxiosError(
        'Unauthorized',
        '401',
        undefined,
        undefined,
        { status: 401, data: { error: 'unauthorized_client' } } as any,
      );

      mockHttpService.post.mockReturnValue(throwError(() => axiosError));

      await expect(
        adapter.exchangeCode(code, codeVerifier, redirectUri),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw BadGatewayException on other errors', async () => {
      const axiosError = new AxiosError(
        'Internal Server Error',
        '500',
        undefined,
        undefined,
        { status: 500, data: {} } as any,
      );

      mockHttpService.post.mockReturnValue(throwError(() => axiosError));

      await expect(
        adapter.exchangeCode(code, codeVerifier, redirectUri),
      ).rejects.toThrow(BadGatewayException);
    });
  });

  describe('verifyIdToken', () => {
    function buildJwt(payload: Record<string, unknown>): string {
      const header = Buffer.from(JSON.stringify({ alg: 'RS256' })).toString(
        'base64url',
      );
      const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
      return `${header}.${body}.fake-signature`;
    }

    it('should extract claims from a valid ID token', async () => {
      const idToken = buildJwt({
        sub: 'user-123',
        email: 'user@example.com',
        preferred_username: 'johndoe',
      });

      const result = await adapter.verifyIdToken(idToken);

      expect(result).toEqual({
        sub: 'user-123',
        email: 'user@example.com',
        preferredUsername: 'johndoe',
      });
    });

    it('should handle token without optional claims', async () => {
      const idToken = buildJwt({ sub: 'user-456' });

      const result = await adapter.verifyIdToken(idToken);

      expect(result).toEqual({
        sub: 'user-456',
        email: undefined,
        preferredUsername: undefined,
      });
    });

    it('should throw UnauthorizedException when sub is missing', async () => {
      const idToken = buildJwt({ email: 'user@example.com' });

      await expect(adapter.verifyIdToken(idToken)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException for malformed token', async () => {
      await expect(adapter.verifyIdToken('not-a-jwt')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException for invalid base64 payload', async () => {
      await expect(
        adapter.verifyIdToken('header.!!!invalid!!!.signature'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('should return logout URL with id_token_hint', async () => {
      const idTokenHint = 'some-id-token';

      const result = await adapter.logout(idTokenHint);

      const url = new URL(result);
      expect(url.origin).toBe('https://keycloak.example.com');
      expect(url.pathname).toBe(
        '/realms/test-realm/protocol/openid-connect/logout',
      );
      expect(url.searchParams.get('id_token_hint')).toBe(idTokenHint);
    });
  });
});
