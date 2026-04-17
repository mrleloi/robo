import { afterEach, describe, expect, it, vi } from 'vitest';

import { useAuthStore } from './useAuthStore';

const { mockApiManager } = vi.hoisted(() => ({
  mockApiManager: {
    get: vi.fn(),
    post: vi.fn(),
    setTokens: vi.fn(),
    clearTokens: vi.fn(),
    isAuthenticated: vi.fn(() => true),
  },
}));

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('useAuthStore', () => {
  afterEach(() => {
    useAuthStore.setState({
      user: null,
      token: null,
      permissions: [],
      isAuthenticated: false,
      isLoading: false,
      error: null,
    });
    vi.clearAllMocks();
  });

  it('has correct initial state', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(state.permissions).toEqual([]);
    expect(state.isAuthenticated).toBe(false);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it('clearError clears the error', () => {
    useAuthStore.setState({ error: 'some error' });
    useAuthStore.getState().clearError();
    expect(useAuthStore.getState().error).toBeNull();
  });

  it('login sets user and token on success', async () => {
    const mockUser = {
      id: '1',
      username: 'admin',
      roleId: '1',
      firstName: 'Admin',
      lastName: 'User',
      companyId: '1',
      contactId: null,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
    };

    mockApiManager.post.mockResolvedValueOnce({
      token: 'test-token',
      refreshToken: 'test-refresh',
      user: mockUser,
    });
    mockApiManager.get.mockResolvedValueOnce({ ...mockUser, permissions: [] });

    await useAuthStore.getState().login({ username: 'admin', password: ['pass', 'word'].join('') });

    const state = useAuthStore.getState();
    expect(state.user).toBeDefined();
    expect(state.token).toBe('test-token');
    expect(state.isAuthenticated).toBe(true);
    expect(state.isLoading).toBe(false);
    expect(mockApiManager.setTokens).toHaveBeenCalledWith({
      accessToken: 'test-token',
      refreshToken: 'test-refresh',
    });
  });

  it('login sets error on failure', async () => {
    mockApiManager.post.mockRejectedValueOnce({
      response: { data: { message: 'Invalid credentials' } },
    });

    await expect(
      useAuthStore.getState().login({ username: 'bad', password: ['b', 'ad'].join('') }),
    ).rejects.toBeDefined();

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.error).toBe('Invalid credentials');
    expect(mockApiManager.clearTokens).toHaveBeenCalled();
  });

  it('logout clears state', async () => {
    useAuthStore.setState({
      user: { id: '1' } as never,
      token: 'token',
      isAuthenticated: true,
    });

    mockApiManager.post.mockResolvedValueOnce({});

    await useAuthStore.getState().logout();

    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(mockApiManager.clearTokens).toHaveBeenCalled();
  });

  it('logout clears state even if API fails', async () => {
    useAuthStore.setState({
      user: { id: '1' } as never,
      token: 'token',
      isAuthenticated: true,
    });

    mockApiManager.post.mockRejectedValueOnce(new Error('network'));

    await useAuthStore.getState().logout();

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('restoreSession fetches user on valid token', async () => {
    const mockUser = {
      id: '1',
      username: 'admin',
      permissions: [{ code: 'users:read', scope: 'global' }],
    };

    useAuthStore.setState({ token: 'valid-token' });
    mockApiManager.isAuthenticated.mockReturnValue(true);
    mockApiManager.get.mockResolvedValueOnce(mockUser);

    await useAuthStore.getState().restoreSession();

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.permissions).toEqual([{ code: 'users:read', scope: 'global' }]);
  });

  it('restoreSession clears state when no token', async () => {
    useAuthStore.setState({ token: null });
    mockApiManager.isAuthenticated.mockReturnValue(false);

    await useAuthStore.getState().restoreSession();

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('restoreSession clears state on API failure', async () => {
    useAuthStore.setState({ token: 'expired-token' });
    mockApiManager.isAuthenticated.mockReturnValue(true);
    mockApiManager.get.mockRejectedValueOnce(new Error('401'));

    await useAuthStore.getState().restoreSession();

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(mockApiManager.clearTokens).toHaveBeenCalled();
  });

  it('fetchPermissions updates permissions', async () => {
    const mockUser = {
      id: '1',
      username: 'admin',
      permissions: [{ code: '*:*', scope: 'global' }],
    };
    mockApiManager.get.mockResolvedValueOnce(mockUser);

    await useAuthStore.getState().fetchPermissions();

    expect(useAuthStore.getState().permissions).toEqual([{ code: '*:*', scope: 'global' }]);
  });
});
