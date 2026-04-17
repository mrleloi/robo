import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of } from 'rxjs';
import { OnboardingApiAdapter } from '@infrastructure/external/onboarding/onboarding-api.adapter';
import type { AxiosResponse } from 'axios';

describe('OnboardingApiAdapter', () => {
  let adapter: OnboardingApiAdapter;
  let httpService: jest.Mocked<HttpService>;
  let configService: jest.Mocked<ConfigService>;

  const mockConfig = {
    'onboarding.baseUrl': 'https://registration-service.example.com',
    'onboarding.clientId': 'test-client-id',
    'onboarding.clientSecret': 'test-client-secret',
    'onboarding.tokenEndpoint': 'https://keycloak.example.com/token',
  };

  const mockTokenResponse = {
    data: {
      access_token: 'mock-access-token',
      expires_in: 300,
      token_type: 'Bearer',
    },
    status: 200,
    statusText: 'OK',
    headers: {},
    config: {} as any,
  } as AxiosResponse;

  beforeEach(() => {
    httpService = {
      post: jest.fn(),
      get: jest.fn(),
    } as unknown as jest.Mocked<HttpService>;

    configService = {
      getOrThrow: jest.fn().mockImplementation((key: string) => {
        if (key in mockConfig)
          return mockConfig[key as keyof typeof mockConfig];
        throw new Error(`Unknown config key: ${key}`);
      }),
      get: jest.fn(),
    } as unknown as jest.Mocked<ConfigService>;

    adapter = new OnboardingApiAdapter(httpService, configService);
  });

  describe('registerUser', () => {
    const payload = {
      loginId: 'user001',
      nric: 'S1234567D',
      email: 'user@example.com',
      mobile_number: '+6591234567',
    };

    beforeEach(() => {
      // Mock the token call for all registerUser tests
      httpService.post.mockImplementation((url: string) => {
        if (url === mockConfig['onboarding.tokenEndpoint']) {
          return of(mockTokenResponse);
        }
        // Default: return empty observable (should be overridden per test)
        return of({} as AxiosResponse);
      });
    });

    it('should return insert result on 201', async () => {
      // Arrange
      const registerResponse = {
        data: {
          status: 'success',
          code: 'user_inserted',
          action: 'insert',
          username: 'user001',
          message: 'new user created successfully!',
          details: 'new user created successfully!',
          request_id: 157344,
        },
        status: 201,
        statusText: 'Created',
        headers: {},
        config: {} as any,
      } as AxiosResponse;

      httpService.post.mockImplementation((url: string) => {
        if (url === mockConfig['onboarding.tokenEndpoint']) {
          return of(mockTokenResponse);
        }
        return of(registerResponse);
      });

      // Act
      const result = await adapter.registerUser(payload);

      // Assert
      expect(result).toEqual({
        status: 'success',
        code: 'user_inserted',
        action: 'insert',
        username: 'user001',
        message: 'new user created successfully!',
        details: 'new user created successfully!',
        requestId: 157344,
      });
    });

    it('should return merge result on 200', async () => {
      // Arrange
      const registerResponse = {
        data: {
          status: 'success',
          code: 'user_merged',
          action: 'merge',
          username: 'user001',
          message: 'user merged',
          details: 'NRIC matched existing user',
          request_id: 157345,
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      } as AxiosResponse;

      httpService.post.mockImplementation((url: string) => {
        if (url === mockConfig['onboarding.tokenEndpoint']) {
          return of(mockTokenResponse);
        }
        return of(registerResponse);
      });

      // Act
      const result = await adapter.registerUser(payload);

      // Assert
      expect(result).toEqual({
        status: 'success',
        code: 'user_merged',
        action: 'merge',
        username: 'user001',
        message: 'user merged',
        details: 'NRIC matched existing user',
        requestId: 157345,
      });
    });

    it('should return reject result on 409 without throwing', async () => {
      // Arrange
      const conflictResponse = {
        data: {
          request_id: 'req-003',
          code: 'duplicate_login',
          rule: 'duplicate_login',
          reason: 'Login ID already registered',
        },
        status: 409,
        statusText: 'Conflict',
        headers: {},
        config: {} as any,
      } as AxiosResponse;

      httpService.post.mockImplementation((url: string) => {
        if (url === mockConfig['onboarding.tokenEndpoint']) {
          return of(mockTokenResponse);
        }
        return of(conflictResponse);
      });

      // Act
      const result = await adapter.registerUser(payload);

      // Assert
      expect(result).toEqual({
        status: 'failed',
        code: 'duplicate_login',
        action: 'reject',
        requestId: 'req-003',
        rule: 'duplicate_login',
        reason: 'Login ID already registered',
      });
    });

    it('should call register endpoint with Bearer token', async () => {
      // Arrange
      const registerResponse = {
        data: {
          status: 'success',
          code: 'user_inserted',
          action: 'insert',
          username: 'user001',
          request_id: 157346,
        },
        status: 201,
        statusText: 'Created',
        headers: {},
        config: {} as any,
      } as AxiosResponse;

      httpService.post.mockImplementation((url: string) => {
        if (url === mockConfig['onboarding.tokenEndpoint']) {
          return of(mockTokenResponse);
        }
        return of(registerResponse);
      });

      // Act
      await adapter.registerUser(payload);

      // Assert
      expect(httpService.post).toHaveBeenCalledWith(
        'https://registration-service.example.com/v1/register',
        payload,
        {
          headers: {
            Authorization: 'Bearer mock-access-token',
            'Content-Type': 'application/json',
          },
          validateStatus: expect.any(Function),
        },
      );
    });
  });

  describe('getServiceToken', () => {
    it('should cache token and reuse on subsequent calls', async () => {
      // Arrange
      httpService.post.mockReturnValue(of(mockTokenResponse));

      // Act
      const token1 = await adapter.getServiceToken();
      const token2 = await adapter.getServiceToken();

      // Assert
      expect(token1).toBe('mock-access-token');
      expect(token2).toBe('mock-access-token');
      // Only one HTTP call should have been made (cached)
      expect(httpService.post).toHaveBeenCalledTimes(1);
    });

    it('should refresh token when expired', async () => {
      // Arrange
      const expiredTokenResponse = {
        ...mockTokenResponse,
        data: {
          access_token: 'expired-token',
          expires_in: 10, // 10s - 30s buffer = already expired
          token_type: 'Bearer',
        },
      } as AxiosResponse;

      const freshTokenResponse = {
        ...mockTokenResponse,
        data: {
          access_token: 'fresh-token',
          expires_in: 300,
          token_type: 'Bearer',
        },
      } as AxiosResponse;

      httpService.post
        .mockReturnValueOnce(of(expiredTokenResponse))
        .mockReturnValueOnce(of(freshTokenResponse));

      // Act
      const token1 = await adapter.getServiceToken();
      const token2 = await adapter.getServiceToken();

      // Assert
      expect(token1).toBe('expired-token');
      expect(token2).toBe('fresh-token');
      expect(httpService.post).toHaveBeenCalledTimes(2);
    });

    it('should send client_credentials grant to token endpoint', async () => {
      // Arrange
      httpService.post.mockReturnValue(of(mockTokenResponse));

      // Act
      await adapter.getServiceToken();

      // Assert
      expect(httpService.post).toHaveBeenCalledWith(
        'https://keycloak.example.com/token',
        'grant_type=client_credentials&client_id=test-client-id&client_secret=test-client-secret',
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
      );
    });
  });
});
