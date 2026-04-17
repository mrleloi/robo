import type { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ApiManager from './apiManager';

// --- Hoisted mocks (accessible inside vi.mock factory) ---
const { mockAxiosInstance, callableMockInstance, mockAxiosPost } = vi.hoisted(() => {
  const _mockAxiosInstance = {
    defaults: { baseURL: '' },
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  };
  const _callableMockInstance = Object.assign(vi.fn(), _mockAxiosInstance);
  const _mockAxiosPost = vi.fn();
  return {
    mockAxiosInstance: _mockAxiosInstance,
    callableMockInstance: _callableMockInstance,
    mockAxiosPost: _mockAxiosPost,
  };
});

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => callableMockInstance),
    post: mockAxiosPost,
  },
}));

// --- Types for interceptor callbacks ---
type RequestFulfilled = (config: InternalAxiosRequestConfig) => InternalAxiosRequestConfig;
type RequestRejected = (error: AxiosError) => Promise<never>;
type ResponseFulfilled = (response: AxiosResponse) => AxiosResponse;
type ResponseRejected = (error: AxiosError) => Promise<unknown>;

let requestFulfilled: RequestFulfilled;
let requestRejected: RequestRejected;
let responseFulfilled: ResponseFulfilled;
let responseRejected: ResponseRejected;

// --- helpers ---

function captureInterceptors() {
  const reqCall = mockAxiosInstance.interceptors.request.use.mock.calls[0];
  requestFulfilled = reqCall[0] as RequestFulfilled;
  requestRejected = reqCall[1] as RequestRejected;

  const resCall = mockAxiosInstance.interceptors.response.use.mock.calls[0];
  responseFulfilled = resCall[0] as ResponseFulfilled;
  responseRejected = resCall[1] as ResponseRejected;
}

function makeConfig(
  overrides: Partial<InternalAxiosRequestConfig> = {},
): InternalAxiosRequestConfig {
  return {
    headers: {
      set: vi.fn(),
      get: vi.fn(),
      has: vi.fn(),
      delete: vi.fn(),
      clear: vi.fn(),
      normalize: vi.fn(),
      concat: vi.fn(),
      toJSON: vi.fn(),
    } as unknown as InternalAxiosRequestConfig['headers'],
    ...overrides,
  } as InternalAxiosRequestConfig;
}

function make401Error(
  configOverrides: Partial<InternalAxiosRequestConfig & { _retry?: boolean }> = {},
): AxiosError {
  return {
    response: { status: 401 },
    config: makeConfig(configOverrides),
    isAxiosError: true,
    toJSON: () => ({}),
    name: 'AxiosError',
    message: 'Request failed with status code 401',
  } as unknown as AxiosError;
}

// --- tests ---

describe('ApiManager', () => {
  let manager: InstanceType<typeof ApiManager>;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    callableMockInstance.mockReset();
    mockAxiosPost.mockReset();
    manager = new ApiManager('http://localhost:3002');
    captureInterceptors();
  });

  afterEach(() => {
    localStorage.clear();
    window.location.href = '';
  });

  // ============================
  // Token management
  // ============================
  describe('token management', () => {
    it('setAccessToken stores token', () => {
      manager.setAccessToken('test-token');
      expect(localStorage.setItem).toHaveBeenCalledWith('admin-accessToken', 'test-token');
    });

    it('setRefreshToken stores token', () => {
      manager.setRefreshToken('test-refresh');
      expect(localStorage.setItem).toHaveBeenCalledWith('admin-refreshToken', 'test-refresh');
    });

    it('setTokens stores both tokens', () => {
      manager.setTokens({ accessToken: 'at', refreshToken: 'rt' });
      expect(localStorage.setItem).toHaveBeenCalledWith('admin-accessToken', 'at');
      expect(localStorage.setItem).toHaveBeenCalledWith('admin-refreshToken', 'rt');
    });

    it('clearTokens removes both tokens', () => {
      manager.clearTokens();
      expect(localStorage.removeItem).toHaveBeenCalledWith('admin-accessToken');
      expect(localStorage.removeItem).toHaveBeenCalledWith('admin-refreshToken');
    });

    it('isAuthenticated returns true when token exists', () => {
      localStorage.setItem('admin-accessToken', 'test');
      expect(manager.isAuthenticated()).toBe(true);
    });

    it('isAuthenticated returns false when no token', () => {
      expect(manager.isAuthenticated()).toBe(false);
    });
  });

  // ============================
  // getInstance
  // ============================
  describe('getInstance', () => {
    it('returns the axios instance', () => {
      const instance = manager.getInstance();
      expect(instance).toBeDefined();
      expect(typeof instance.get).toBe('function');
      expect(typeof instance.post).toBe('function');
    });
  });

  // ============================
  // Request interceptor
  // ============================
  describe('request interceptor', () => {
    it('attaches Bearer token when access token exists', () => {
      localStorage.setItem('admin-accessToken', 'my-token');
      const config = makeConfig();
      const result = requestFulfilled(config);
      expect(result.headers.Authorization).toBe('Bearer my-token');
    });

    it('does not attach Authorization when no access token', () => {
      const config = makeConfig();
      const result = requestFulfilled(config);
      expect(result.headers.Authorization).toBeUndefined();
    });

    it.each(['post', 'put', 'patch'] as const)(
      'injects default companyId into %s body',
      (method) => {
        const config = makeConfig({ method, data: { name: 'test' } });
        const result = requestFulfilled(config);
        expect(result.data).toEqual({ companyId: 'COM-00000001', name: 'test' });
      },
    );

    it('does not override companyId if already provided', () => {
      const config = makeConfig({
        method: 'post',
        data: { companyId: 'CUSTOM-001', name: 'foo' },
      });
      const result = requestFulfilled(config);
      expect(result.data.companyId).toBe('CUSTOM-001');
    });

    it('does not inject companyId for GET requests', () => {
      const config = makeConfig({ method: 'get' });
      const result = requestFulfilled(config);
      expect(result.data).toBeUndefined();
    });

    it('does not inject companyId when body is an array', () => {
      const config = makeConfig({ method: 'post', data: [1, 2, 3] });
      const result = requestFulfilled(config);
      expect(result.data).toEqual([1, 2, 3]);
    });

    it('does not inject companyId when body is FormData', () => {
      const formData = new FormData();
      formData.append('file', 'test');
      const config = makeConfig({ method: 'post', data: formData });
      const result = requestFulfilled(config);
      expect(result.data).toBeInstanceOf(FormData);
    });

    it('does not inject companyId when body is null', () => {
      const config = makeConfig({ method: 'post', data: null });
      const result = requestFulfilled(config);
      expect(result.data).toBeNull();
    });

    it('request error handler rejects with the error', async () => {
      const error = { message: 'network error' } as AxiosError;
      await expect(requestRejected(error)).rejects.toEqual(error);
    });
  });

  // ============================
  // Response interceptor
  // ============================
  describe('response interceptor', () => {
    it('passes through successful responses', () => {
      const response = { data: { ok: true }, status: 200 } as AxiosResponse;
      const result = responseFulfilled(response);
      expect(result).toBe(response);
    });

    it('rejects non-401 errors without attempting refresh', async () => {
      const error = {
        response: { status: 500 },
        config: makeConfig({ url: '/v1/items' }),
        isAxiosError: true,
      } as unknown as AxiosError;

      await expect(responseRejected(error)).rejects.toBe(error);
    });

    it.each(['/v1/auth/login', '/v1/auth/refresh'])(
      'rejects 401 on %s endpoint without refresh',
      async (url) => {
        const error = make401Error({ url });
        localStorage.setItem('admin-refreshToken', 'rt');
        await expect(responseRejected(error)).rejects.toBe(error);
      },
    );

    it('rejects 401 when no refresh token available', async () => {
      const error = make401Error({ url: '/v1/protected' });
      await expect(responseRejected(error)).rejects.toBe(error);
    });

    it('does not retry a request that already has _retry flag', async () => {
      localStorage.setItem('admin-refreshToken', 'valid-refresh');
      const error = make401Error({ url: '/v1/protected' });
      (error.config as InternalAxiosRequestConfig & { _retry?: boolean })._retry = true;

      await expect(responseRejected(error)).rejects.toBe(error);
      expect(mockAxiosPost).not.toHaveBeenCalled();
    });

    it('refreshes token and retries the original request on 401', async () => {
      localStorage.setItem('admin-refreshToken', 'valid-refresh');

      mockAxiosPost.mockResolvedValueOnce({
        data: { accessToken: 'new-access', refreshToken: 'new-refresh' },
      });
      callableMockInstance.mockResolvedValueOnce({ data: { success: true } });

      const error = make401Error({ url: '/v1/protected' });
      const result = await responseRejected(error);

      expect(mockAxiosPost).toHaveBeenCalledWith(
        expect.stringContaining('/v1/auth/refresh'),
        {},
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer valid-refresh',
          }),
        }),
      );
      expect(localStorage.setItem).toHaveBeenCalledWith('admin-accessToken', 'new-access');
      expect(localStorage.setItem).toHaveBeenCalledWith('admin-refreshToken', 'new-refresh');
      expect(callableMockInstance).toHaveBeenCalledWith(error.config);
      expect(result).toEqual({ data: { success: true } });
    });

    it('does not store new refresh token when not returned', async () => {
      localStorage.setItem('admin-refreshToken', 'old-refresh');

      mockAxiosPost.mockResolvedValueOnce({
        data: { accessToken: 'new-access' },
      });
      callableMockInstance.mockResolvedValueOnce({ data: {} });

      const error = make401Error({ url: '/v1/protected' });
      await responseRejected(error);

      const refreshTokenCalls = (
        localStorage.setItem as ReturnType<typeof vi.fn>
      ).mock.calls.filter((call: string[]) => call[0] === 'admin-refreshToken');
      // Only the initial setItem from the test, not a second one from refresh
      expect(refreshTokenCalls).toHaveLength(1);
      expect(refreshTokenCalls[0][1]).toBe('old-refresh');
    });

    it('clears tokens and redirects to /login when refresh fails', async () => {
      localStorage.setItem('admin-refreshToken', 'expired-refresh');

      const refreshError = new Error('Refresh failed');
      mockAxiosPost.mockRejectedValueOnce(refreshError);

      const error = make401Error({ url: '/v1/protected' });
      await expect(responseRejected(error)).rejects.toBe(refreshError);

      expect(localStorage.removeItem).toHaveBeenCalledWith('admin-accessToken');
      expect(localStorage.removeItem).toHaveBeenCalledWith('admin-refreshToken');
      expect(window.location.href).toBe('/login');
    });

    it('throws when refresh token disappears between check and refresh call', async () => {
      // First getItem('admin-refreshToken') returns a value (in the interceptor check),
      // second call returns null (inside refreshAccessToken).
      let refreshTokenCallCount = 0;
      const getItemMock = localStorage.getItem as ReturnType<typeof vi.fn>;
      const originalGetItem = getItemMock.getMockImplementation() as (key: string) => string | null;
      getItemMock.mockImplementation((key: string) => {
        if (key === 'admin-refreshToken') {
          refreshTokenCallCount++;
          if (refreshTokenCallCount === 1) return 'temp-token';
          return null;
        }
        return originalGetItem(key);
      });

      const error = make401Error({ url: '/v1/protected' });
      await expect(responseRejected(error)).rejects.toThrow('No refresh token available');

      expect(window.location.href).toBe('/login');

      // Restore original mock implementation so subsequent tests are not affected
      getItemMock.mockImplementation(originalGetItem);
    });

    it('queues concurrent requests during refresh and resolves them after', async () => {
      localStorage.setItem('admin-refreshToken', 'valid-refresh');

      let resolveRefresh!: (value: unknown) => void;
      mockAxiosPost.mockReturnValueOnce(
        new Promise((resolve) => {
          resolveRefresh = resolve;
        }),
      );

      // First 401 triggers refresh
      const error1 = make401Error({ url: '/v1/resource-a' });
      const promise1 = responseRejected(error1);

      // Second 401 while refresh in progress — queued
      const error2 = make401Error({ url: '/v1/resource-b' });
      const promise2 = responseRejected(error2);

      // Set up retry responses
      callableMockInstance
        .mockResolvedValueOnce({ data: { result: 'a' } })
        .mockResolvedValueOnce({ data: { result: 'b' } });

      resolveRefresh({ data: { accessToken: 'new-token' } });

      const [result1, result2] = await Promise.all([promise1, promise2]);

      expect(result1).toEqual({ data: { result: 'a' } });
      expect(result2).toEqual({ data: { result: 'b' } });
      expect(mockAxiosPost).toHaveBeenCalledTimes(1);
    });

    it('rejects all queued requests when refresh fails', async () => {
      localStorage.setItem('admin-refreshToken', 'valid-refresh');

      let rejectRefresh!: (reason: unknown) => void;
      mockAxiosPost.mockReturnValueOnce(
        new Promise((_resolve, reject) => {
          rejectRefresh = reject;
        }),
      );

      const error1 = make401Error({ url: '/v1/resource-a' });
      const promise1 = responseRejected(error1);

      const error2 = make401Error({ url: '/v1/resource-b' });
      const promise2 = responseRejected(error2);

      rejectRefresh(new Error('Refresh failed'));

      const results = await Promise.allSettled([promise1, promise2]);
      expect(results[0].status).toBe('rejected');
      expect(results[1].status).toBe('rejected');
    });
  });

  // ============================
  // HTTP methods
  // ============================
  describe('HTTP methods', () => {
    it('get calls api.get and returns response.data', async () => {
      mockAxiosInstance.get.mockResolvedValueOnce({ data: { items: [1] } });
      const result = await manager.get('/v1/items');
      expect(mockAxiosInstance.get).toHaveBeenCalledWith('/v1/items', undefined);
      expect(result).toEqual({ items: [1] });
    });

    it('get passes config to api.get', async () => {
      mockAxiosInstance.get.mockResolvedValueOnce({ data: {} });
      await manager.get('/v1/items', { params: { page: 1 } });
      expect(mockAxiosInstance.get).toHaveBeenCalledWith('/v1/items', { params: { page: 1 } });
    });

    it('post calls api.post and returns response.data', async () => {
      mockAxiosInstance.post.mockResolvedValueOnce({ data: { id: '1' } });
      const result = await manager.post('/v1/items', { name: 'new' });
      expect(mockAxiosInstance.post).toHaveBeenCalledWith('/v1/items', { name: 'new' }, undefined);
      expect(result).toEqual({ id: '1' });
    });

    it.each(['put', 'patch'] as const)(
      '%s calls api method and returns response.data',
      async (method) => {
        mockAxiosInstance[method].mockResolvedValueOnce({ data: { ok: true } });
        const result = await manager[method]('/v1/items/1', { name: method });
        expect(mockAxiosInstance[method]).toHaveBeenCalledWith(
          '/v1/items/1',
          { name: method },
          undefined,
        );
        expect(result).toEqual({ ok: true });
      },
    );

    it('delete calls api.delete and returns response.data', async () => {
      mockAxiosInstance.delete.mockResolvedValueOnce({ data: { deleted: true } });
      const result = await manager.delete('/v1/items/1');
      expect(mockAxiosInstance.delete).toHaveBeenCalledWith('/v1/items/1', undefined);
      expect(result).toEqual({ deleted: true });
    });
  });

  // ============================
  // Constructor
  // ============================
  describe('constructor', () => {
    it('registers both request and response interceptors', () => {
      // Already called once in beforeEach when creating manager
      expect(mockAxiosInstance.interceptors.request.use).toHaveBeenCalled();
      expect(mockAxiosInstance.interceptors.response.use).toHaveBeenCalled();
    });
  });
});
