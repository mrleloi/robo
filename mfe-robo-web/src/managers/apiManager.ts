import { ROUTES } from '@/constants/routes';
import { useClientStore } from '@/store/useClientStore';
import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';

interface TokenResponse {
  accessToken: string;
  refreshToken: string;
}

interface RefreshTokenResponse {
  accessToken: string;
  refreshToken?: string;
}

const toError = (err: unknown): Error => (err instanceof Error ? err : new Error(String(err)));

// Storage key constants — namespaced to avoid collisions with other apps (e.g. admin)
const STORAGE_KEY_ACCESS_TOKEN = 'portal-accessToken';
const STORAGE_KEY_REFRESH_TOKEN = 'portal-refreshToken';

class ApiManager {
  private api: AxiosInstance;
  private isRefreshing = false;
  private failedQueue: Array<{
    resolve: (value?: unknown) => void;
    reject: (reason?: unknown) => void;
  }> = [];

  constructor(baseURL: string = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001') {
    this.api = axios.create({
      baseURL: `${baseURL}/api`,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  /**
   * Setup request and response interceptors
   */
  private setupInterceptors(): void {
    // Request interceptor - Add access token and TR client userId
    this.api.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        const token = this.getAccessToken();
        if (token && config.headers) {
          config.headers.Authorization = `Bearer ${token}`;
        }

        // TR impersonation: inject userId for non-auth, non-tr endpoints
        const url = config.url ?? '';
        const skipInjection = url.includes('/auth/') || url.includes('/tr/');
        if (!skipInjection) {
          const selectedClient = useClientStore.getState().selectedClient;
          if (selectedClient) {
            config.params = { ...config.params, userId: selectedClient.userId };
          }
        }

        return config;
      },
      (error: AxiosError) => {
        return Promise.reject(error);
      },
    );

    // Response interceptor - Handle token refresh
    this.api.interceptors.response.use(
      (response: AxiosResponse) => {
        return response;
      },
      async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & {
          _retry?: boolean;
        };

        const isAuthEndpoint =
          originalRequest.url?.includes('/auth/login') ||
          originalRequest.url?.includes('/auth/refresh');
        const hasRefreshToken = !!this.getRefreshToken();

        if (
          error.response?.status === 401 &&
          !originalRequest._retry &&
          !isAuthEndpoint &&
          hasRefreshToken
        ) {
          if (this.isRefreshing) {
            return new Promise((resolve, reject) => {
              this.failedQueue.push({ resolve, reject });
            })
              .then(() => {
                return this.api(originalRequest);
              })
              .catch((err: unknown) => {
                return Promise.reject(toError(err));
              });
          }

          originalRequest._retry = true;
          this.isRefreshing = true;

          try {
            const newAccessToken = await this.refreshAccessToken();
            this.setAccessToken(newAccessToken);
            this.processQueue(null);
            return this.api(originalRequest);
          } catch (refreshError) {
            this.processQueue(refreshError);
            this.clearTokens();
            window.location.href = ROUTES.LOGIN;
            return Promise.reject(toError(refreshError));
          } finally {
            this.isRefreshing = false;
          }
        }

        return Promise.reject(error);
      },
    );
  }

  /**
   * Process queued requests after token refresh
   */
  private processQueue(error: unknown): void {
    this.failedQueue.forEach((promise) => {
      if (error) {
        promise.reject(error);
      } else {
        promise.resolve();
      }
    });

    this.failedQueue = [];
  }

  /**
   * Refresh the access token using refresh token
   * Backend expects refresh token via Bearer Authorization header
   */
  private async refreshAccessToken(): Promise<string> {
    const refreshToken = this.getRefreshToken();

    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    try {
      // Backend expects refresh token in Authorization header, not in body
      const response = await axios.post<RefreshTokenResponse>(
        `${this.api.defaults.baseURL}/v1/auth/refresh`,
        {},
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${refreshToken}`,
          },
        },
      );

      const { accessToken, refreshToken: newRefreshToken } = response.data;

      if (newRefreshToken) {
        this.setRefreshToken(newRefreshToken);
      }

      return accessToken;
    } catch (error) {
      console.error('Failed to refresh token:', error);
      throw error;
    }
  }

  /**
   * Get access token from storage
   */
  private getAccessToken(): string | null {
    return localStorage.getItem(STORAGE_KEY_ACCESS_TOKEN);
  }

  /**
   * Get refresh token from storage
   */
  private getRefreshToken(): string | null {
    return localStorage.getItem(STORAGE_KEY_REFRESH_TOKEN);
  }

  /**
   * Set access token in storage
   */
  public setAccessToken(token: string): void {
    localStorage.setItem(STORAGE_KEY_ACCESS_TOKEN, token);
  }

  /**
   * Set refresh token in storage
   */
  public setRefreshToken(token: string): void {
    localStorage.setItem(STORAGE_KEY_REFRESH_TOKEN, token);
  }

  /**
   * Set both tokens at once (useful after login)
   */
  public setTokens(tokens: TokenResponse): void {
    this.setAccessToken(tokens.accessToken);
    this.setRefreshToken(tokens.refreshToken);
  }

  /**
   * Clear all tokens from storage
   */
  public clearTokens(): void {
    localStorage.removeItem(STORAGE_KEY_ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEY_REFRESH_TOKEN);
  }

  /**
   * Check if user is authenticated
   */
  public isAuthenticated(): boolean {
    return !!this.getAccessToken();
  }

  /**
   * Get the axios instance for custom requests
   */
  public getInstance(): AxiosInstance {
    return this.api;
  }

  /**
   * HTTP Methods
   */
  public async get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.api.get<T>(url, config);
    return response.data;
  }

  public async post<T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const response = await this.api.post<T>(url, data, config);
    return response.data;
  }

  public async put<T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const response = await this.api.put<T>(url, data, config);
    return response.data;
  }

  public async patch<T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const response = await this.api.patch<T>(url, data, config);
    return response.data;
  }

  public async delete<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.api.delete<T>(url, config);
    return response.data;
  }
}

// Export singleton instance
export const apiManager = new ApiManager();

// Export class for testing or multiple instances
export default ApiManager;
